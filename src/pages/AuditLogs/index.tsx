import { useMemo, useState } from 'react';
import '../../styles/elite-operations-workspaces.css';
import { PageContainer } from '../../components/layout/PageContainer';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { AwaitingTelemetry } from '../../components/ui/AwaitingTelemetry';
import { useBackendQuery } from '../../hooks/useBackendQuery';
import { api } from '../../lib/apiClient';
import { useStore } from '../../store/useStore';
import {
  deriveTelemetryLink,
  formatAge,
  telemetryLabel,
} from '../../lib/observability';
import { asList } from '../../components/ui/AwaitingTelemetry';
import { FileCheck, Search, RefreshCw } from 'lucide-react';
import type { AuditRecord } from '../../types';

/**
 * Audit — append-only history from backend.
 * Never claims IMMUTABLE unless rows actually come from the audit store.
 * Empty backend ⇒ honest empty state, not hardcoded theater.
 */

function normalizeAuditRow(row: any): AuditRecord {
  return {
    eventId: String(row.event_id ?? row.eventId ?? row.id ?? 'UNKNOWN'),
    timestamp: String(row.timestamp ?? row.ts ?? row.created_at ?? row.time ?? ''),
    actor: String(row.actor ?? row.user ?? row.principal ?? '—'),
    actorType: (row.actor_type ?? row.actorType ?? 'system') as AuditRecord['actorType'],
    action: String(row.action ?? row.event ?? row.operation ?? '—'),
    target: row.target != null ? String(row.target) : row.resource != null ? String(row.resource) : undefined,
    reason: row.reason != null ? String(row.reason) : undefined,
    policy: row.policy != null ? String(row.policy) : undefined,
    authorization: row.authorization != null ? String(row.authorization) : undefined,
    risk: row.risk,
    decisionId: row.decision_id ?? row.decisionId,
    correlationId: row.correlation_id ?? row.correlationId,
    traceId: row.trace_id ?? row.traceId,
    result: row.result != null ? String(row.result) : undefined,
    outcome: row.outcome != null ? String(row.outcome) : row.status != null ? String(row.status) : undefined,
  };
}

export function AuditLogsPage() {
  const [search, setSearch] = useState('');
  const isLive = useStore((s) => s.isUsingLiveBackendData);
  const lastSyncAt = useStore((s) => s.lastSyncAt);
  const wsConnected = useStore((s) => s.wsConnected);
  const showToast = useStore((s) => s.showToast);

  const link = deriveTelemetryLink({
    isConnected: Boolean(wsConnected ?? isLive),
    isUsingLiveBackendData: isLive,
    lastSyncAt,
  });

  const query = useBackendQuery(['audit-logs'], () => api.getAuditLogs(), {
    refetchInterval: 20_000,
    refetchIntervalInBackground: false,
  });

  const auditListObserved = Array.isArray(query.data) || ['logs', 'items', 'data', 'audit_logs', 'records', 'events'].some((key) => Array.isArray((query.data as any)?.[key]) || Array.isArray((query.data as any)?.data?.[key]));
  const rows = useMemo(() => {
    const list = asList(query.data, ['logs', 'items', 'data', 'audit_logs', 'records', 'events']);
    return list.filter((row: any) => row && typeof row === 'object').map(normalizeAuditRow);
  }, [query.data]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      (r) =>
        r.actor.toLowerCase().includes(q) ||
        r.action.toLowerCase().includes(q) ||
        (r.target || '').toLowerCase().includes(q) ||
        (r.correlationId || '').toLowerCase().includes(q) ||
        r.eventId.toLowerCase().includes(q)
    );
  }, [rows, search]);

  const handleRefresh = () => {
    query.refetch().then((result) => {
      if (result.error) {
        showToast(`Audit refresh failed: ${result.error.message}`);
        return;
      }
      const payload = result.data as any;
      const collectionObserved = Array.isArray(payload) ||
        ['logs', 'items', 'data', 'audit_logs', 'records', 'events'].some((key) =>
          Array.isArray(payload?.[key]) || Array.isArray(payload?.data?.[key])
        );
      if (!collectionObserved) {
        showToast('Audit request completed, but the response did not expose a recognized audit collection.');
        return;
      }
      showToast(`Audit refreshed — ${asList(result.data, ['logs', 'items', 'data', 'audit_logs', 'records', 'events']).length} rows`);
    });
  };

  return (
    <PageContainer>
      <div className="elite-audit-logs-page space-y-4">
      <div className="elite-page-heading flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-slate-800/80">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2 font-mono">
              <FileCheck className="w-5 h-5 text-cyan-400" />
              AUDIT
            </h1>
            <Badge
              variant={
                link === 'live' ? 'success' : link === 'stale' || link === 'degraded' ? 'warning' : 'default'
              }
              liveDot={link === 'live'}
            >
              {link === 'live' ? `LIVE · ${formatAge(lastSyncAt)}` : telemetryLabel(link)}
            </Badge>
            {rows.length > 0 && (
              <Badge variant="cyan" size="sm">
                {rows.length} events
              </Badge>
            )}
          </div>
          <p className="text-xs text-slate-400 font-mono mt-0.5">
            Decision &amp; action history from backend audit store — not a demo trail
          </p>
        </div>
        <Button
          size="sm"
          variant="outline"
          onClick={handleRefresh}
          leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
        >
          Refresh
        </Button>
      </div>

      <div className="elite-audit-filter relative mt-4">
        <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter actor, action, target, correlation…"
          className="w-full bg-slate-950/60 border border-slate-800 rounded-lg pl-9 pr-3 py-2 text-xs font-mono text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-cyan-500/40"
        />
      </div>

      {query.isLoading && <div className="mt-4"><AwaitingTelemetry label="Loading audit trail" detail="GET /audit-logs" /></div>}

      {query.isError && (
        <div className="mt-4">
          <AwaitingTelemetry error={query.error?.message || 'Audit endpoint unreachable'} />
        </div>
      )}

      {!query.isLoading && !query.isError && filtered.length === 0 && (
        <div className="mt-4">
          <AwaitingTelemetry
            label={search ? 'No matching audit events' : auditListObserved ? 'No audit events' : 'Audit collection not exposed'}
            detail={
              search
                ? 'No rows match filter'
                : auditListObserved
                  ? 'Backend returned an empty audit list — not simulated'
                  : 'The response did not contain a recognized audit collection; empty state is not inferred.'
            }
          />
        </div>
      )}

      {filtered.length > 0 && (
        <Card variant="glass" className="mt-4 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left font-mono text-[11px]">
              <thead>
                <tr className="border-b border-slate-800 text-slate-500 uppercase text-[10px]">
                  <th className="px-3 py-2 font-medium">Time</th>
                  <th className="px-3 py-2 font-medium">Actor</th>
                  <th className="px-3 py-2 font-medium">Action</th>
                  <th className="px-3 py-2 font-medium">Target</th>
                  <th className="px-3 py-2 font-medium">Outcome</th>
                  <th className="px-3 py-2 font-medium">Correlation</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((r) => (
                  <tr key={`${r.eventId}-${r.timestamp}-${r.actor}-${r.action}`} className="border-b border-slate-900/80 text-slate-300 hover:bg-white/[0.02]">
                    <td className="px-3 py-2 whitespace-nowrap text-slate-500">
                      {r.timestamp
                        ? new Date(r.timestamp).toLocaleString()
                        : '—'}
                    </td>
                    <td className="px-3 py-2">
                      <span className="text-slate-200">{r.actor}</span>
                      <span className="ml-1.5 text-[10px] text-slate-600 uppercase">{r.actorType}</span>
                    </td>
                    <td className="px-3 py-2 text-cyan-300/90">{r.action}</td>
                    <td className="px-3 py-2 text-slate-400">{r.target || '—'}</td>
                    <td className="px-3 py-2">
                      {r.outcome || r.result || '—'}
                    </td>
                    <td className="px-3 py-2 text-slate-600 truncate max-w-[140px]">
                      {r.correlationId || r.traceId || r.eventId}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
      </div>
    </PageContainer>
  );
}

export default AuditLogsPage;
