import { useMemo, useState } from 'react';
import { PageContainer } from '../../components/layout/PageContainer';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { AwaitingTelemetry, asList } from '../../components/ui/AwaitingTelemetry';
import { useBackendQuery } from '../../hooks/useBackendQuery';
import { api } from '../../lib/apiClient';
import { useStore } from '../../store/useStore';
import {
  deriveTelemetryLink,
  formatAge,
  telemetryLabel,
} from '../../lib/observability';
import { GitBranch, Clock } from 'lucide-react';

/**
 * Distributed trace explorer — OpenTelemetry-style fields when backend provides them.
 * Static SPANS mocks are intentionally absent.
 */

interface SpanRow {
  traceId: string;
  spanId: string;
  parentSpanId?: string;
  service: string;
  operation: string;
  startTime?: string;
  durationMs: number | null;
  status: string;
  attributes?: Record<string, unknown>;
}

function normalizeSpan(row: any, idx: number): SpanRow {
  return {
    traceId: String(row.trace_id ?? row.traceId ?? row.trace ?? `trace-${idx}`),
    spanId: String(row.span_id ?? row.spanId ?? row.id ?? `span-${idx}`),
    parentSpanId: row.parent_span_id ?? row.parentSpanId ?? row.parent,
    service: String(row.service ?? row.component ?? row.name ?? 'unknown'),
    operation: String(row.operation ?? row.name ?? row.span_name ?? '—'),
    startTime: row.start_time ?? row.startTime ?? row.timestamp,
    durationMs:
      typeof row.duration_ms === 'number'
        ? row.duration_ms
        : typeof row.durationMs === 'number'
          ? row.durationMs
          : typeof row.duration === 'number'
            ? row.duration
            : typeof row.ms === 'number'
              ? row.ms
              : null,
    status: String(row.status ?? row.status_code ?? 'unset'),
    attributes: row.attributes ?? row.tags ?? undefined,
  };
}

export function TracesPage() {
  const [selectedTrace, setSelectedTrace] = useState<string | null>(null);
  const isLive = useStore((s) => s.isUsingLiveBackendData);
  const lastSyncAt = useStore((s) => s.lastSyncAt);
  const wsConnected = useStore((s) => s.wsConnected);

  const link = deriveTelemetryLink({
    isConnected: Boolean(wsConnected ?? isLive),
    isUsingLiveBackendData: isLive,
    lastSyncAt,
  });

  const query = useBackendQuery(['traces', 'recent'], () => api.getTracesRecent(), {
    refetchInterval: 12_000,
  });

  const spans = useMemo(() => {
    const list = asList(query.data, ['traces', 'spans', 'items', 'data', 'records']);
    // Flatten: each item may be a trace with nested spans
    const out: SpanRow[] = [];
    list.forEach((item: any, i: number) => {
      if (Array.isArray(item.spans)) {
        item.spans.forEach((s: any, j: number) =>
          out.push(
            normalizeSpan(
              { ...s, trace_id: item.trace_id ?? item.traceId ?? s.trace_id },
              i * 1000 + j
            )
          )
        );
      } else {
        out.push(normalizeSpan(item, i));
      }
    });
    return out;
  }, [query.data]);

  const byTrace = useMemo(() => {
    const map = new Map<string, SpanRow[]>();
    for (const s of spans) {
      const arr = map.get(s.traceId) || [];
      arr.push(s);
      map.set(s.traceId, arr);
    }
    return map;
  }, [spans]);

  const traceIds = Array.from(byTrace.keys());
  const activeTrace = selectedTrace && byTrace.has(selectedTrace) ? selectedTrace : traceIds[0] || null;
  const activeSpans = activeTrace ? byTrace.get(activeTrace) || [] : [];
  const maxDur = Math.max(...activeSpans.map((s) => s.durationMs ?? 0), 1);

  return (
    <PageContainer>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800/80">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2 font-mono">
              <GitBranch className="w-5 h-5 text-cyan-400" />
              TRACES
            </h1>
            <Badge
              variant={
                link === 'live' ? 'success' : link === 'stale' || link === 'degraded' ? 'warning' : 'default'
              }
              liveDot={link === 'live'}
            >
              {link === 'live' ? `LIVE · ${formatAge(lastSyncAt)}` : telemetryLabel(link)}
            </Badge>
            <Badge variant="cyan" size="sm">
              {traceIds.length} traces · {spans.length} spans
            </Badge>
          </div>
          <p className="text-xs text-slate-400 font-mono mt-0.5">
            Distributed execution from backend — not static span theater
          </p>
        </div>
      </div>

      {query.isLoading && spans.length === 0 && (
        <div className="mt-4">
          <AwaitingTelemetry label="Loading traces" detail="GET /traces/recent" />
        </div>
      )}
      {query.isError && spans.length === 0 && (
        <div className="mt-4">
          <AwaitingTelemetry error={query.error?.message || 'Traces endpoint unreachable'} />
        </div>
      )}
      {!query.isLoading && !spans.length && !query.isError && (
        <div className="mt-4">
          <AwaitingTelemetry
            label="No traces"
            detail="Backend returned an empty list — not simulated"
          />
        </div>
      )}

      {spans.length > 0 && (
        <>
        {query.isError && <div role="status" className="mt-3 rounded-lg border border-amber-400/20 bg-amber-400/5 p-2 text-[10px] text-amber-200">Refresh failed · displaying the last successful trace snapshot.</div>}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mt-4">
          <Card variant="glass" className="p-3 max-h-[560px] overflow-y-auto">
            <div className="text-[10px] font-mono text-slate-500 uppercase mb-2">Trace IDs</div>
            <div className="space-y-1">
              {traceIds.map((tid) => {
                const count = byTrace.get(tid)?.length || 0;
                return (
                  <button
                    key={tid}
                    type="button"
                    onClick={() => setSelectedTrace(tid)}
                    className={`w-full text-left px-2 py-1.5 rounded-lg font-mono text-[11px] border ${
                      activeTrace === tid
                        ? 'border-cyan-500/40 bg-cyan-500/10 text-cyan-200'
                        : 'border-transparent text-slate-400 hover:bg-white/[0.03]'
                    }`}
                  >
                    <div className="truncate">{tid}</div>
                    <div className="text-[10px] text-slate-600">{count} spans</div>
                  </button>
                );
              })}
            </div>
          </Card>

          <Card variant="glass" className="lg:col-span-2 p-4">
            <div className="flex items-center gap-2 mb-3 font-mono text-xs text-slate-300">
              <Clock className="w-3.5 h-3.5 text-cyan-400" />
              Waterfall · {activeTrace}
            </div>
            <div className="space-y-2">
              {activeSpans.map((span) => {
                const pct =
                  span.durationMs != null ? Math.max(2, (span.durationMs / maxDur) * 100) : 0;
                return (
                  <div key={span.spanId} className="font-mono text-[11px]">
                    <div className="flex items-center justify-between gap-2 mb-0.5">
                      <span className="text-slate-200 truncate">
                        <span className="text-slate-500">{span.service}</span>
                        {' · '}
                        {span.operation}
                      </span>
                      <span className="text-slate-500 shrink-0">
                        {span.durationMs != null ? `${span.durationMs} ms` : '—'}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-900 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-cyan-500/60"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="text-[10px] text-slate-600 mt-0.5">
                      span {span.spanId}
                      {span.parentSpanId ? ` · parent ${span.parentSpanId}` : ''}
                      {' · '}
                      {span.status}
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
        </>
      )}
    </PageContainer>
  );
}

export default TracesPage;
