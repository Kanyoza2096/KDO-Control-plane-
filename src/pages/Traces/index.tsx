import { useMemo, useState } from 'react';
import { PageContainer } from '../../components/layout/PageContainer';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { AwaitingTelemetry } from '../../components/ui/AwaitingTelemetry';
import { useBackendQuery } from '../../hooks/useBackendQuery';
import { api } from '../../lib/apiClient';
import {
  buildWaterfall,
  deriveExplorerState,
  filterSpans,
  groupSpansByTrace,
  normalizeSpanList,
  POLL_INTERVAL_MS,
  pollCadenceLabel,
  TRACE_STORE_ABSENCE_DETAIL,
} from '../../lib/traceExplorer';
import { formatAge } from '../../lib/observability';
import { GitBranch, Clock, RefreshCw, Search } from 'lucide-react';

/**
 * Distributed trace explorer.
 *
 * Renders only what the backend returns; no static span mocks. KDO does not yet
 * retain a queryable trace store (see docs/TRACE_EXPLORER_AUDIT_2026-12-26.md),
 * so this page states that plainly instead of implying live streaming.
 */

export function TracesPage() {
  const [selectedTrace, setSelectedTrace] = useState<string | null>(null);
  const [queryText, setQueryText] = useState('');

  const query = useBackendQuery(['traces', 'recent'], () => api.getTracesRecent(), {
    refetchInterval: POLL_INTERVAL_MS,
  });

  const spans = useMemo(() => normalizeSpanList(query.data), [query.data]);
  const filtered = useMemo(() => filterSpans(spans, queryText), [spans, queryText]);
  const byTrace = useMemo(() => groupSpansByTrace(filtered), [filtered]);

  const state = deriveExplorerState({
    isLoading: query.isLoading,
    isError: query.isError,
    spanCount: spans.length,
  });

  const traceIds = Array.from(byTrace.keys());
  const activeTrace =
    selectedTrace && byTrace.has(selectedTrace) ? selectedTrace : traceIds[0] ?? null;
  const waterfall = useMemo(
    () => buildWaterfall(activeTrace ? byTrace.get(activeTrace) ?? [] : []),
    [byTrace, activeTrace]
  );
  const activeIsError = waterfall.some((row) => row.isError);
  const axisSpan = Math.max(...waterfall.map((row) => row.offsetPct + row.widthPct), 1);

  return (
    <PageContainer>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800/80">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2 font-mono">
              <GitBranch className="w-5 h-5 text-cyan-400" />
              TRACES
            </h1>
            <Badge variant="default">{pollCadenceLabel()}</Badge>
            <Badge variant="cyan" size="sm">
              {traceIds.length} traces · {spans.length} spans
            </Badge>
            {activeIsError && (
              <Badge variant="warning" size="sm">
                span errors
              </Badge>
            )}
          </div>
          <p className="text-xs text-slate-400 font-mono mt-0.5">
            Distributed execution from backend — not static span theater
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={queryText}
              onChange={(event) => setQueryText(event.target.value)}
              placeholder="Filter span / service"
              aria-label="Filter spans"
              className="pl-7 pr-2 py-1 rounded-lg bg-slate-900/60 border border-slate-800 text-[11px] font-mono text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-cyan-500/40"
            />
          </div>
          <button
            type="button"
            onClick={() => void query.refetch()}
            disabled={query.isFetching}
            className="flex items-center gap-1.5 px-2 py-1 rounded-lg border border-slate-800 bg-slate-900/60 text-[11px] font-mono text-slate-300 hover:border-cyan-500/40 disabled:opacity-50"
            aria-label="Refresh traces"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${query.isFetching ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {state === 'loading' && (
        <div className="mt-4">
          <AwaitingTelemetry label="Loading traces" detail="GET /traces/recent" />
        </div>
      )}
      {state === 'error' && (
        <div className="mt-4">
          <AwaitingTelemetry error={query.error?.message || 'Traces endpoint unreachable'} />
        </div>
      )}
      {state === 'empty' && (
        <div className="mt-4">
          <AwaitingTelemetry label="No traces returned" detail={TRACE_STORE_ABSENCE_DETAIL} />
        </div>
      )}

      {state === 'ready' && (
        <>
          {query.isError && (
            <div
              role="status"
              className="mt-3 rounded-lg border border-amber-400/20 bg-amber-400/5 p-2 text-[10px] text-amber-200"
            >
              Refresh failed · displaying the last successful trace snapshot
              {query.dataUpdatedAt
                ? ` (${formatAge(new Date(query.dataUpdatedAt).toISOString())})`
                : ''}
              .
            </div>
          )}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mt-4">
            <Card variant="glass" className="p-3 max-h-[560px] overflow-y-auto">
              <div className="text-[10px] font-mono text-slate-500 uppercase mb-2">Trace IDs</div>
              {traceIds.length === 0 ? (
                <p className="text-[11px] font-mono text-slate-500 px-1">
                  No span matches the current filter.
                </p>
              ) : (
                <div className="space-y-1">
                  {traceIds.map((tid) => {
                    const group = byTrace.get(tid) ?? [];
                    const traceHasError = group.some((row) => row.status && buildWaterfall([row]).some((r) => r.isError));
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
                        <div className="text-[10px] text-slate-600">
                          {group.length} spans{traceHasError ? ' · has error' : ''}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </Card>

            <Card variant="glass" className="lg:col-span-2 p-4">
              <div className="flex items-center gap-2 mb-3 font-mono text-xs text-slate-300">
                <Clock className="w-3.5 h-3.5 text-cyan-400" />
                Waterfall · {activeTrace ?? '—'}
              </div>
              {waterfall.length === 0 ? (
                <p className="text-[11px] font-mono text-slate-500">
                  No spans to lay out for this trace.
                </p>
              ) : (
                <div className="space-y-2">
                  {waterfall.map((row) => (
                    <div
                      key={row.spanId}
                      className="font-mono text-[11px]"
                      style={{ paddingLeft: `${row.depth * 14}px` }}
                      data-depth={row.depth}
                    >
                      <div className="flex items-center justify-between gap-2 mb-0.5">
                        <span className={`truncate ${row.isError ? 'text-rose-300' : 'text-slate-200'}`}>
                          <span className="text-slate-500">{row.service}</span>
                          {' · '}
                          {row.operation}
                        </span>
                        <span className="text-slate-500 shrink-0">
                          {row.durationMs != null ? `${row.durationMs} ms` : '—'}
                        </span>
                      </div>
                      <div className="relative h-1.5 rounded-full bg-slate-900 overflow-hidden">
                        <div
                          className={`absolute h-full rounded-full ${
                            row.isError ? 'bg-rose-500/70' : 'bg-cyan-500/60'
                          }`}
                          style={{
                            left: `${(row.offsetPct / axisSpan) * 100}%`,
                            width: `${(row.widthPct / axisSpan) * 100}%`,
                          }}
                        />
                      </div>
                      <div className="text-[10px] text-slate-600 mt-0.5">
                        span {row.spanId}
                        {row.parentSpanId ? ` · parent ${row.parentSpanId}` : ' · root'}
                        {' · '}
                        <span className={row.isError ? 'text-rose-400' : undefined}>{row.status}</span>
                        {row.offsetMs > 0 ? ` · +${row.offsetMs} ms` : ''}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </>
      )}
    </PageContainer>
  );
}

export default TracesPage;
