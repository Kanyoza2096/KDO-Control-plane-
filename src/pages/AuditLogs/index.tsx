import { Fragment, useMemo, useState } from 'react';
import '../../styles/elite-operations-workspaces.css';
import { PageContainer } from '../../components/layout/PageContainer';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { AwaitingTelemetry } from '../../components/ui/AwaitingTelemetry';
import { useBackendQuery } from '../../hooks/useBackendQuery';
import { api } from '../../lib/apiClient';
import { useStore } from '../../store/useStore';
import { formatAge } from '../../lib/observability';
import { asList } from '../../components/ui/AwaitingTelemetry';
import { AlertTriangle, Check, ChevronRight, Copy, FileCheck, RefreshCw, Search } from 'lucide-react';
import type { AuditRecord } from '../../types';

/**
 * Audit — append-only history from backend.
 * Never claims IMMUTABLE unless rows actually come from the audit store.
 * Empty backend ⇒ honest empty state, not hardcoded theater.
 */

type AuditRow = Omit<AuditRecord, 'actorType'> & {
  actorType: string;
  timestampLabel: string;
  timestampRaw: string;
  timestampValid: boolean;
};

type AuditFreshness = {
  label: string;
  variant: 'default' | 'cyan' | 'warning' | 'error';
};

const textOrUnknown = (value: unknown): string => {
  if (value == null) return 'UNKNOWN';
  const text = String(value).trim();
  return text === '' ? 'UNKNOWN' : text;
};

const optionalText = (value: unknown): string | undefined => {
  if (value == null) return undefined;
  const text = String(value).trim();
  return text === '' ? undefined : text;
};

function normalizeTimestamp(value: unknown): Pick<AuditRow, 'timestamp' | 'timestampLabel' | 'timestampRaw' | 'timestampValid'> {
  const raw = value == null ? '' : String(value).trim();
  if (!raw) return { timestamp: '', timestampLabel: 'UNKNOWN', timestampRaw: '', timestampValid: false };
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) {
    return { timestamp: raw, timestampLabel: 'INVALID TIMESTAMP', timestampRaw: raw, timestampValid: false };
  }
  return { timestamp: raw, timestampLabel: parsed.toLocaleString(), timestampRaw: raw, timestampValid: true };
}

function normalizeAuditRow(row: any): AuditRow {
  const timestamp = normalizeTimestamp(row.timestamp ?? row.ts ?? row.created_at ?? row.time);
  return {
    eventId: textOrUnknown(row.event_id ?? row.eventId ?? row.id),
    ...timestamp,
    actor: textOrUnknown(row.actor ?? row.user ?? row.principal),
    actorType: row.actor_type != null || row.actorType != null
      ? textOrUnknown(row.actor_type ?? row.actorType).toUpperCase()
      : 'UNKNOWN',
    action: textOrUnknown(row.action ?? row.event ?? row.operation),
    target: optionalText(row.target ?? row.resource),
    reason: optionalText(row.reason),
    policy: optionalText(row.policy),
    authorization: optionalText(row.authorization),
    risk: row.risk,
    decisionId: optionalText(row.decision_id ?? row.decisionId),
    correlationId: optionalText(row.correlation_id ?? row.correlationId),
    traceId: optionalText(row.trace_id ?? row.traceId),
    result: optionalText(row.result),
    outcome: optionalText(row.outcome) ?? optionalText(row.result) ?? optionalText(row.status),
  };
}

function auditRowKey(row: AuditRow, index: number): string {
  return `${row.eventId}:${row.timestamp}:${index}`;
}

function CopyControl({
  text,
  label,
  copied,
  onCopy,
}: {
  text: string;
  label: string;
  copied: boolean;
  onCopy: (text: string) => void;
}) {
  return (
    <button
      type="button"
      aria-label={`Copy ${label}`}
      title={`Copy ${label}`}
      onClick={() => onCopy(text)}
      className="inline-flex min-h-8 min-w-8 shrink-0 items-center justify-center rounded p-1 text-slate-500 hover:text-slate-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
    >
      {copied ? <Check className="h-3 w-3 text-cyan-300" /> : <Copy className="h-3 w-3" />}
    </button>
  );
}

function AuditDetails({
  row,
  rowKey,
  copiedKey,
  onCopy,
}: {
  row: AuditRow;
  rowKey: string;
  copiedKey: string | null;
  onCopy: (key: string, text: string) => void;
}) {
  const fields: Array<[string, string | undefined]> = [
    ['Reason', row.reason],
    ['Policy', row.policy],
    ['Authorization', row.authorization],
    ['Decision ID', row.decisionId],
    ['Trace ID', row.traceId],
    ['Risk', row.risk != null ? String(row.risk) : undefined],
  ];
  const visibleFields = fields.filter(([, value]) => value != null && String(value).trim() !== '');
  const hasEventId = row.eventId !== 'UNKNOWN';

  return (
    <div className="mt-3 border-t border-slate-800/80 pt-3">
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <span className="font-mono text-[9px] uppercase tracking-wider text-slate-500">Event ID</span>
        <code className="min-w-0 break-all font-mono text-[10px] text-slate-300">{row.eventId}</code>
        {hasEventId && (
          <CopyControl
            text={row.eventId}
            label="event ID"
            copied={copiedKey === `${rowKey}:event`}
            onCopy={(text) => onCopy(`${rowKey}:event`, text)}
          />
        )}
      </div>

      {visibleFields.length > 0 ? (
        <dl className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {visibleFields.map(([label, value]) => (
            <div key={label} className="min-w-0">
              <dt className="font-mono text-[9px] uppercase tracking-wider text-slate-500">{label}</dt>
              <dd className="mt-0.5 break-words [overflow-wrap:anywhere] font-mono text-[11px] text-slate-300">{value}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="mt-2 font-mono text-[10px] text-slate-500">No additional governance fields supplied by the backend.</p>
      )}

      {!row.timestampValid && row.timestampRaw && (
        <p className="mt-3 break-all font-mono text-[10px] text-amber-300/90">Raw timestamp: {row.timestampRaw}</p>
      )}
    </div>
  );
}

export function AuditLogsPage() {
  const [search, setSearch] = useState('');
  const [expandedKey, setExpandedKey] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const showToast = useStore((s) => s.showToast);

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
    return rows.filter((r) =>
      [
        r.eventId,
        r.actor,
        r.actorType,
        r.action,
        r.target,
        r.outcome,
        r.correlationId,
        r.traceId,
        r.reason,
        r.policy,
        r.authorization,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q)
    );
  }, [rows, search]);

  const auditObservedAt = query.dataUpdatedAt > 0 ? new Date(query.dataUpdatedAt).toISOString() : null;
  const freshness: AuditFreshness = (() => {
    if (query.isLoading) return { label: 'LOADING', variant: 'default' };
    if (query.isError) {
      return rows.length > 0
        ? { label: `STALE · ${formatAge(auditObservedAt)}`, variant: 'warning' }
        : { label: 'UNAVAILABLE', variant: 'error' };
    }
    if (!auditObservedAt) return { label: 'UNKNOWN', variant: 'default' };
    if (query.isFetching) return { label: `REFRESHING · ${formatAge(auditObservedAt)}`, variant: 'cyan' };
    const age = Date.now() - new Date(auditObservedAt).getTime();
    if (!Number.isFinite(age) || age > 60_000) {
      return { label: `STALE · ${formatAge(auditObservedAt)}`, variant: 'warning' };
    }
    return { label: `OBSERVED · ${formatAge(auditObservedAt)}`, variant: 'cyan' };
  })();

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      const result = await query.refetch();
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
    } catch (error) {
      showToast(`Audit refresh failed: ${error instanceof Error ? error.message : 'unknown error'}`);
    } finally {
      setIsRefreshing(false);
    }
  };

  const copyText = async (key: string, text: string) => {
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard API unavailable');
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey((current) => (current === key ? null : current)), 1200);
    } catch {
      showToast('Clipboard unavailable');
    }
  };

  const toggleDetails = (key: string) => {
    setExpandedKey((current) => (current === key ? null : key));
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
              <Badge variant={freshness.variant}>
                {freshness.label}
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
            loading={isRefreshing}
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
            placeholder="Filter actor, action, target, correlation, event…"
            aria-label="Filter audit events"
            className="w-full bg-slate-950/60 border border-slate-800 rounded-lg pl-9 pr-3 py-2 text-xs font-mono text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-cyan-500/40"
          />
        </div>

        {query.isLoading && <div className="mt-4"><AwaitingTelemetry label="Loading audit trail" detail="GET /audit-logs" /></div>}

        {query.isError && rows.length > 0 && (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-500/20 bg-amber-500/[0.06] px-3 py-2.5 text-[11px] text-amber-200">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
            <div className="min-w-0">
              <p className="font-mono uppercase tracking-wide">Audit refresh failed</p>
              <p className="mt-0.5 break-words text-amber-200/80">
                {query.error?.message || 'Audit endpoint unreachable'} · showing last observed rows from {formatAge(auditObservedAt)}.
              </p>
            </div>
          </div>
        )}

        {query.isError && rows.length === 0 && (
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
          <>
            <Card variant="glass" className="mt-4 hidden overflow-hidden xl:block">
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
                    {filtered.map((r, index) => {
                      const rowKey = auditRowKey(r, index);
                      const expanded = expandedKey === rowKey;
                      const correlation = r.correlationId || r.traceId;
                      return (
                        <Fragment key={rowKey}>
                          <tr className="border-b border-slate-900/80 text-slate-300 hover:bg-white/[0.02]">
                            <td className="px-3 py-2 whitespace-nowrap">
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  aria-expanded={expanded}
                                  aria-label={`${expanded ? 'Hide' : 'Show'} details for ${r.action}`}
                                  onClick={() => toggleDetails(rowKey)}
                                  className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded text-slate-500 hover:text-slate-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
                                >
                                  <ChevronRight className={`h-3.5 w-3.5 transition-transform ${expanded ? 'rotate-90' : ''}`} />
                                </button>
                                <span
                                  className={r.timestampValid ? 'text-slate-500' : 'text-amber-300'}
                                  title={r.timestampRaw || undefined}
                                >
                                  {r.timestampLabel}
                                </span>
                              </div>
                            </td>
                            <td className="px-3 py-2">
                              <span className="text-slate-200">{r.actor}</span>
                              <span className={`ml-1.5 text-[10px] uppercase ${r.actorType === 'UNKNOWN' ? 'text-amber-300' : 'text-slate-600'}`}>{r.actorType}</span>
                            </td>
                            <td className="px-3 py-2 break-words [overflow-wrap:anywhere] text-cyan-300/90">{r.action}</td>
                            <td className="px-3 py-2 break-words [overflow-wrap:anywhere] text-slate-400">{r.target || 'UNKNOWN'}</td>
                            <td className="px-3 py-2 break-words [overflow-wrap:anywhere]">{r.outcome || 'UNKNOWN'}</td>
                            <td className="px-3 py-2">
                              <div className="flex min-w-0 items-center gap-1">
                                <span className="max-w-[150px] truncate text-slate-600" title={correlation || undefined}>{correlation || 'UNKNOWN'}</span>
                                {correlation && (
                                  <CopyControl
                                    text={correlation}
                                    label="correlation ID"
                                    copied={copiedKey === `${rowKey}:correlation`}
                                    onCopy={(text) => copyText(`${rowKey}:correlation`, text)}
                                  />
                                )}
                              </div>
                            </td>
                          </tr>
                          {expanded && (
                            <tr className="border-b border-slate-900/80 bg-slate-950/50">
                              <td colSpan={6} className="px-3 pb-3 pt-0">
                                <AuditDetails row={r} rowKey={rowKey} copiedKey={copiedKey} onCopy={copyText} />
                              </td>
                            </tr>
                          )}
                        </Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </Card>

            <div className="mt-4 grid gap-2 md:grid-cols-2 xl:hidden">
              {filtered.map((r, index) => {
                const rowKey = auditRowKey(r, index);
                const expanded = expandedKey === rowKey;
                const correlation = r.correlationId || r.traceId;
                return (
                  <article key={rowKey} className="rounded-xl border border-slate-800/80 bg-slate-950/40 p-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`font-mono text-[10px] ${r.timestampValid ? 'text-slate-500' : 'text-amber-300'}`} title={r.timestampRaw || undefined}>
                            {r.timestampLabel}
                          </span>
                        </div>
                        <p className="mt-1 break-words [overflow-wrap:anywhere] font-mono text-xs text-cyan-300/90">{r.action}</p>
                      </div>
                      <button
                        type="button"
                        aria-expanded={expanded}
                        onClick={() => toggleDetails(rowKey)}
                        className="inline-flex min-h-8 shrink-0 items-center gap-1 rounded-lg border border-slate-800 px-2 text-[10px] font-mono text-slate-400 hover:text-slate-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
                      >
                        <ChevronRight className={`h-3.5 w-3.5 transition-transform ${expanded ? 'rotate-90' : ''}`} />
                        {expanded ? 'Hide' : 'Details'}
                      </button>
                    </div>

                    <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 font-mono text-[11px]">
                      <div className="min-w-0">
                        <dt className="text-[9px] uppercase tracking-wider text-slate-500">Actor</dt>
                        <dd className="mt-0.5 break-words [overflow-wrap:anywhere] text-slate-200">
                          {r.actor}
                          <span className={`ml-1 text-[9px] uppercase ${r.actorType === 'UNKNOWN' ? 'text-amber-300' : 'text-slate-600'}`}>{r.actorType}</span>
                        </dd>
                      </div>
                      <div className="min-w-0">
                        <dt className="text-[9px] uppercase tracking-wider text-slate-500">Outcome</dt>
                        <dd className="mt-0.5 break-words [overflow-wrap:anywhere] text-slate-300">{r.outcome || 'UNKNOWN'}</dd>
                      </div>
                      <div className="col-span-2 min-w-0">
                        <dt className="text-[9px] uppercase tracking-wider text-slate-500">Target</dt>
                        <dd className="mt-0.5 break-words [overflow-wrap:anywhere] text-slate-400">{r.target || 'UNKNOWN'}</dd>
                      </div>
                      <div className="col-span-2 min-w-0">
                        <dt className="text-[9px] uppercase tracking-wider text-slate-500">Correlation</dt>
                        <dd className="mt-0.5 flex min-w-0 items-center gap-1 text-slate-500">
                          <span className="truncate" title={correlation || undefined}>{correlation || 'UNKNOWN'}</span>
                          {correlation && (
                            <CopyControl
                              text={correlation}
                              label="correlation ID"
                              copied={copiedKey === `${rowKey}:correlation`}
                              onCopy={(text) => copyText(`${rowKey}:correlation`, text)}
                            />
                          )}
                        </dd>
                      </div>
                    </dl>

                    {expanded && <AuditDetails row={r} rowKey={rowKey} copiedKey={copiedKey} onCopy={copyText} />}
                  </article>
                );
              })}
            </div>
          </>
        )}
      </div>
    </PageContainer>
  );
}

export default AuditLogsPage;
