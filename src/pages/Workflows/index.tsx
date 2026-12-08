import { useEffect, useMemo, useState } from 'react';
import '../../styles/elite-operations-workspaces.css';
import '../../styles/operations-console.css';
import { PageContainer } from '../../components/layout/PageContainer';
import { Button } from '../../components/ui/Button';
import { AwaitingTelemetry, asList } from '../../components/ui/AwaitingTelemetry';
import { useStore } from '../../store/useStore';
import { api } from '../../lib/apiClient';
import { useBackendQuery } from '../../hooks/useBackendQuery';
import {
  deriveTelemetryLink,
  displayMetric,
  formatAge,
  observeNumber,
} from '../../lib/observability';
import { Play, Pause, RefreshCw, Clock, Activity, AlertTriangle, Gauge } from 'lucide-react';
import type { WorkflowItem } from '../../types';
import { EvidencePageChrome } from '../../components/evidence/EvidencePageChrome';

const PULSE_RING_CIRCUMFERENCE = 2 * Math.PI * 44;

/**
 * Workflows — physiological processes of the organism.
 * Metrics only from backend/store; no invented SLA or pipeline speed.
 */

function normalizeWorkflow(row: any): WorkflowItem | null {
  const stableId = row?.id ?? row?.workflow_id ?? row?.workflowId ?? row?.name;
  if (stableId === undefined || stableId === null || String(stableId).trim() === '') return null;
  const rawStatus = String(row.status ?? row.state ?? '').toLowerCase();
  const allowedStatuses = ['idle', 'running', 'completed', 'queued', 'failed', 'paused', 'unknown'];
  const status = allowedStatuses.includes(rawStatus) ? rawStatus : 'unknown';
  return {
    id: String(stableId),
    name: String(row.name ?? row.id ?? row.workflow_id ?? 'UNKNOWN'),
    category: String(row.category ?? row.kind ?? row.type ?? 'unknown'),
    runtime: String(row.runtime ?? row.engine ?? '—'),
    status: status as WorkflowItem['status'],
    healthScore:
      typeof row.healthScore === 'number'
        ? row.healthScore
        : typeof row.health === 'number'
          ? row.health
          : null,
    throughput: String(row.throughput ?? row.rate ?? '—'),
    latencyMs:
      typeof row.latencyMs === 'number'
        ? row.latencyMs
        : typeof row.latency_ms === 'number'
          ? row.latency_ms
          : typeof row.latency === 'number'
            ? row.latency
            : null,
    lastExecuted: row.lastExecuted ?? row.last_executed ?? row.updated_at ?? null,
    activeExecutions:
      typeof row.activeExecutions === 'number'
        ? row.activeExecutions
        : typeof row.active_executions === 'number'
          ? row.active_executions
          : undefined,
    failureRate:
      typeof row.failureRate === 'number'
        ? row.failureRate
        : typeof row.failure_rate === 'number'
          ? row.failure_rate
          : null,
    p95Ms:
      typeof row.p95Ms === 'number'
        ? row.p95Ms
        : typeof row.p95_ms === 'number'
          ? row.p95_ms
          : typeof row.p95 === 'number'
            ? row.p95
            : null,
  };
}

export function WorkflowsPage() {
  const storeWorkflows = useStore((s) => s.workflows);
  const setWorkflows = useStore((s) => s.setWorkflows);
  const toggleWorkflowStatus = useStore((s) => s.toggleWorkflowStatus);
  const showToast = useStore((s) => s.showToast);
  const isLive = useStore((s) => s.isUsingLiveBackendData);
  const lastSyncAt = useStore((s) => s.lastSyncAt);
  const wsConnected = useStore((s) => s.wsConnected);

  const [filter, setFilter] = useState<'all' | 'running' | 'paused' | 'failed'>('all');

  const link = deriveTelemetryLink({
    isConnected: Boolean(wsConnected ?? isLive),
    isUsingLiveBackendData: isLive,
    lastSyncAt,
    forceDemo: false,
  });

  const wfQ = useBackendQuery(['workflows', 'status'], () => api.getWorkflows(), {
    refetchInterval: 12_000,
    refetchIntervalInBackground: false,
  });

  useEffect(() => {
    if (wfQ.isError) {
      setWorkflows([]);
      return;
    }
    if (wfQ.data === undefined) return;
    const list = asList(wfQ.data, ['workflows', 'items', 'data', 'pipelines']);
    // Replace the projection even for an explicit empty response; never keep stale rows.
    // Rows without a stable backend identity are excluded rather than assigned synthetic IDs.
    setWorkflows(list.map(normalizeWorkflow).filter((row): row is WorkflowItem => row !== null));
  }, [wfQ.data, wfQ.isError, setWorkflows]);

  const workflowSourceObserved = !wfQ.isError && (Array.isArray(wfQ.data) || ['workflows', 'items', 'data', 'pipelines'].some((key) => Array.isArray((wfQ.data as any)?.[key]) || Array.isArray((wfQ.data as any)?.data?.[key])));
  const workflows = storeWorkflows;

  const filtered = useMemo(() => {
    return workflows.filter((w) => {
      if (filter === 'all') return true;
      if (filter === 'paused') return w.status === 'paused' || w.status === 'idle';
      return w.status === filter;
    });
  }, [workflows, filter]);

  const running = workflows.filter((w) => w.status === 'running').length;
  const failed = workflows.filter((w) => w.status === 'failed').length;

  const latencies = workflows
    .map((w) => w.latencyMs)
    .filter((n): n is number => typeof n === 'number' && Number.isFinite(n));
  const avgLatency =
    latencies.length > 0
      ? Math.round(latencies.reduce((a, b) => a + b, 0) / latencies.length)
      : null;

  const p95s = workflows
    .map((w) => w.p95Ms)
    .filter((n): n is number => typeof n === 'number' && Number.isFinite(n));
  const avgP95 =
    p95s.length > 0 ? Math.round(p95s.reduce((a, b) => a + b, 0) / p95s.length) : null;

  const failRates = workflows
    .map((w) => w.failureRate)
    .filter((n): n is number => typeof n === 'number' && Number.isFinite(n));
  const avgFail =
    failRates.length > 0
      ? failRates.reduce((a, b) => a + b, 0) / failRates.length
      : null;

  const avgLatObs = observeNumber(avgLatency, avgLatency != null ? 'backend' : 'none');
  const p95Obs = observeNumber(avgP95, avgP95 != null ? 'backend' : 'none');
  const failObs = observeNumber(avgFail, avgFail != null ? 'backend' : 'none');

  const queued = workflows.filter((w) => w.status === 'queued').length;
  const completed = workflows.filter((w) => w.status === 'completed').length;
  const paused = workflows.filter((w) => w.status === 'paused' || w.status === 'idle').length;

  const healthScores = workflows
    .map((w) => w.healthScore)
    .filter((n): n is number => typeof n === 'number' && Number.isFinite(n));
  const avgHealth = healthScores.length
    ? healthScores.reduce((a, b) => a + b, 0) / healthScores.length
    : null;
  const healthPct = avgHealth != null ? Math.max(0, Math.min(100, Math.round(avgHealth))) : null;
  const healthTone = healthPct == null ? 'unknown' : healthPct >= 70 ? 'live' : healthPct >= 40 ? 'warn' : 'bad';
  const healthLabel = healthPct == null ? 'HEALTH NOT EXPOSED' : healthPct >= 70 ? 'OBSERVED STABLE' : healthPct >= 40 ? 'OBSERVED DEGRADED' : 'OBSERVED CRITICAL';
  const ringOffset = healthPct == null ? PULSE_RING_CIRCUMFERENCE : PULSE_RING_CIRCUMFERENCE - (healthPct / 100) * PULSE_RING_CIRCUMFERENCE;

  const bottlenecks = workflows.filter((w) => w.status === 'failed' || (typeof w.failureRate === 'number' && w.failureRate > 0));
  const latencySeries = workflows.filter((w) => typeof w.latencyMs === 'number' && Number.isFinite(w.latencyMs)).slice(0, 7);
  const maxLatency = latencySeries.reduce((max, w) => Math.max(max, w.latencyMs ?? 0), 0);

  const categoryRows = useMemo(() => {
    const grouped = new Map<string, { total: number; failed: number; rates: number[] }>();
    for (const wf of workflows) {
      const key = (wf.category || 'unknown').trim() || 'unknown';
      const row = grouped.get(key) ?? { total: 0, failed: 0, rates: [] };
      row.total += 1;
      if (wf.status === 'failed') row.failed += 1;
      if (typeof wf.failureRate === 'number' && Number.isFinite(wf.failureRate)) row.rates.push(wf.failureRate);
      grouped.set(key, row);
    }
    return [...grouped.entries()]
      .map(([name, row]) => ({
        name,
        total: row.total,
        value: row.rates.length
          ? row.rates.reduce((a, b) => a + b, 0) / row.rates.length
          : row.total
            ? (row.failed / row.total) * 100
            : null,
        basis: row.rates.length ? 'failure rate' : 'failed share',
      }))
      .filter((row): row is { name: string; total: number; value: number; basis: string } => row.value !== null)
      .sort((a, b) => b.value - a.value)
      .slice(0, 6);
  }, [workflows]);

  const handleRefresh = () => {
    wfQ.refetch().then((r) => {
      if (r.error) showToast(`Workflows refresh FAILED: ${r.error.message}`);
      else showToast('Workflows refreshed');
    });
  };

  const statusTone = (status: string) => status === 'failed' ? 'bad' : status === 'running' ? 'live' : status === 'paused' || status === 'idle' ? 'warn' : '';

  return (
    <PageContainer>
      <div className="elite-workflow-ops-page oc-page">
        <EvidencePageChrome
          eyebrow="EXECUTION / WORKFLOWS"
          title="Workflow Operations"
          description="Real-time system health and process orchestration. Every value is projected from backend workflow rows; missing health, latency or failure evidence stays unknown."
          source="GET /workflow/status"
          state={wfQ.isError ? 'ERROR' : workflowSourceObserved ? link === 'live' ? 'LIVE' : 'DEGRADED' : 'UNKNOWN'}
        >
          <div className="flex flex-wrap items-center gap-2">
            {(['all', 'running', 'paused', 'failed'] as const).map((st) => (
              <Button key={st} size="sm" variant={filter === st ? 'cyber' : 'secondary'} onClick={() => setFilter(st)}>
                {st.toUpperCase()}
              </Button>
            ))}
            <Button size="sm" variant="outline" onClick={handleRefresh} leftIcon={<RefreshCw className="w-3.5 h-3.5" />}>Refresh</Button>
          </div>
        </EvidencePageChrome>

        <div className="oc-grid oc-grid-pulse">
          <section className="oc-panel" aria-label="Operational pulse">
            <div className="oc-panel-head">
              <div>
                <div className="oc-eyebrow">OPERATIONAL PULSE</div>
                <h2 className="oc-panel-title">Workflow stability</h2>
              </div>
              <span className="oc-panel-note"><Gauge className="mr-1 inline h-3 w-3" />BACKEND ROWS</span>
            </div>
            <div className="oc-ring-wrap">
              <svg className="oc-ring" width="132" height="132" viewBox="0 0 110 110" role="img" aria-label={healthPct != null ? `Average workflow health ${healthPct} percent` : 'Average workflow health unknown'}>
                <circle className="oc-ring-track" cx="55" cy="55" r="44" strokeWidth="9" />
                <circle className={healthTone === 'warn' ? 'oc-ring-value warn' : healthTone === 'bad' ? 'oc-ring-value bad' : 'oc-ring-value'} cx="55" cy="55" r="44" strokeWidth="9" strokeDasharray={PULSE_RING_CIRCUMFERENCE} strokeDashoffset={ringOffset} />
              </svg>
              <div className="oc-ring-copy">
                <div className="oc-ring-value-text">{healthPct != null ? `${healthPct}%` : '—'}</div>
                <div className="oc-ring-label">{healthPct != null ? 'AVERAGE HEALTH' : 'HEALTH NOT EXPOSED'}</div>
              </div>
              <span className={`oc-pill ${healthTone === 'live' ? 'live' : healthTone === 'warn' ? 'warn' : healthTone === 'bad' ? 'bad' : ''}`}>
                <span className="oc-dot" />{healthLabel}
              </span>
            </div>
            <div className="oc-divider" />
            <div className="oc-facts">
              <div className="oc-fact">
                <div className="oc-fact-label">Observed rows</div>
                <div className="oc-fact-value">{workflowSourceObserved ? String(workflows.length) : 'UNKNOWN'}</div>
              </div>
              <div className="oc-fact">
                <div className="oc-fact-label">Avg p95</div>
                <div className="oc-fact-value">{p95Obs.value != null ? `${displayMetric(p95Obs)} ms` : 'UNKNOWN'}</div>
              </div>
              <div className="oc-fact">
                <div className="oc-fact-label">Avg failure rate</div>
                <div className="oc-fact-value">{failObs.value != null ? `${displayMetric(failObs, { digits: 1 })}%` : 'UNKNOWN'}</div>
              </div>
              <div className="oc-fact">
                <div className="oc-fact-label">Paused / idle</div>
                <div className="oc-fact-value">{workflowSourceObserved ? String(paused) : 'UNKNOWN'}</div>
              </div>
            </div>
          </section>

          <div className="oc-grid">
            <div className="oc-stat-grid">
              <div className="oc-stat">
                <div className="oc-stat-label"><Activity className="h-3 w-3" />Total workflows</div>
                <div className="oc-stat-value">{workflowSourceObserved ? String(workflows.length) : '—'}</div>
                <div className="oc-stat-sub">{workflowSourceObserved ? `${running} running · ${queued} queued · ${completed} done` : 'SOURCE UNKNOWN'}</div>
              </div>
              <div className="oc-stat">
                <div className="oc-stat-label"><Play className="h-3 w-3" />Running</div>
                <div className="oc-stat-value">{workflowSourceObserved ? String(running) : '—'}</div>
                <div className="oc-stat-sub">observed workflow rows</div>
              </div>
              <div className="oc-stat">
                <div className="oc-stat-label"><Clock className="h-3 w-3" />Avg latency</div>
                <div className="oc-stat-value">{avgLatObs.value != null ? `${displayMetric(avgLatObs)} ms` : '—'}</div>
                <div className="oc-stat-sub">{workflowSourceObserved ? 'from workflow rows' : 'source unknown'}</div>
              </div>
            </div>

            <div className="oc-grid oc-grid-main">
              <section className="oc-panel" aria-label="Performance trends">
                <div className="oc-panel-head">
                  <div>
                    <div className="oc-eyebrow">PERFORMANCE TRENDS</div>
                    <h2 className="oc-panel-title">Latency by workflow</h2>
                  </div>
                  <span className="oc-panel-note">{latencySeries.length ? `${latencySeries.length} SAMPLES` : 'NO SAMPLES'}</span>
                </div>
                {latencySeries.length ? (
                  <div className="oc-bars" role="img" aria-label="Per-workflow latency bars">
                    {latencySeries.map((wf) => {
                      const height = maxLatency > 0 ? Math.max(8, Math.round(((wf.latencyMs ?? 0) / maxLatency) * 100)) : 8;
                      return (
                        <div className="oc-bar" key={wf.id} title={`${wf.name}: ${wf.latencyMs} ms`}>
                          <div className={`oc-bar-fill ${(wf.latencyMs ?? 0) >= maxLatency * 0.85 ? 'warn' : ''}`} style={{ height: `${height}%` }} />
                          <div className="oc-bar-label">{wf.name}</div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="oc-empty">No latency samples were returned by the workflow source. Trend remains UNKNOWN.</div>
                )}
              </section>

              <section className="oc-panel" aria-label="Critical bottlenecks">
                <div className="oc-panel-head">
                  <div>
                    <div className="oc-eyebrow">CRITICAL BOTTLENECKS</div>
                    <h2 className="oc-panel-title">Needs attention</h2>
                  </div>
                  <AlertTriangle className={`h-4 w-4 ${bottlenecks.length ? 'text-[var(--kdo-rose)]' : 'text-[var(--kdo-text-faint)]'}`} />
                </div>
                <div className="oc-stat-value" style={{ fontSize: '1.7rem' }}>{workflowSourceObserved ? String(bottlenecks.length) : '—'}</div>
                <div className="oc-stat-sub">{workflowSourceObserved ? 'FAILED OR NON-ZERO FAILURE RATE' : 'FAILURE EVIDENCE NOT EXPOSED'}</div>
                <div className="oc-divider" />
                {bottlenecks.length ? (
                  <div className="oc-alerts">
                    {bottlenecks.slice(0, 3).map((wf) => (
                      <div className="oc-alert bad" key={wf.id}>
                        <span className="oc-alert-dot" />
                        <div className="min-w-0">
                          <div className="oc-alert-title">{wf.name}</div>
                          <div className="oc-alert-detail">{String(wf.status).toUpperCase()}{wf.failureRate != null ? ` · ${wf.failureRate}% failure rate` : ''}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="oc-empty">{workflowSourceObserved ? 'No failed workflow or non-zero failure rate was reported.' : 'The workflow source did not expose failure evidence.'}</div>
                )}
                <Button size="sm" variant="secondary" className="mt-3" onClick={() => setFilter('failed')}>Review failed</Button>
              </section>
            </div>
          </div>
        </div>

        {wfQ.isLoading && workflows.length === 0 && (
          <AwaitingTelemetry label="Loading workflows" detail="GET /workflow/status" />
        )}
        {wfQ.isError && workflows.length === 0 && (
          <AwaitingTelemetry error={wfQ.error?.message || 'Workflows endpoint unreachable'} />
        )}
        {!wfQ.isLoading && !wfQ.isError && filtered.length === 0 && (
          <AwaitingTelemetry
            label={filter !== 'all' ? 'No matching workflows' : workflowSourceObserved ? 'No workflows' : 'Workflow collection not exposed'}
            detail={
              filter !== 'all'
                ? `No workflows match filter “${filter}”`
                : workflowSourceObserved
                  ? 'Backend returned an explicitly empty workflow list'
                  : 'The response did not contain a recognized workflow collection; inventory remains UNKNOWN.'
            }
          />
        )}

        {filtered.length > 0 && (
          <div className="oc-grid oc-grid-main">
            <section className="oc-panel" aria-label="Active workflow instances">
              <div className="oc-panel-head">
                <div>
                  <div className="oc-eyebrow">ACTIVE WORKFLOW INSTANCES</div>
                  <h2 className="oc-panel-title">Pipelines ({filtered.length})</h2>
                </div>
                <span className="oc-panel-note">GOVERNED PAUSE / RESUME</span>
              </div>
              <div className="oc-table-wrap">
                <table className="oc-table">
                  <thead>
                    <tr>
                      <th>Process name</th>
                      <th>Status</th>
                      <th>Category</th>
                      <th className="oc-num">Latency</th>
                      <th className="oc-num">Fail rate</th>
                      <th className="oc-num">Health</th>
                      <th>Last executed</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((wf) => (
                      <tr key={wf.id}>
                        <td data-label="Process">
                          <div className="oc-strong">{wf.name}</div>
                          <div className="text-[8px] text-[var(--kdo-text-faint)]">{wf.runtime || 'runtime not reported'}</div>
                        </td>
                        <td data-label="Status"><span className={`oc-pill ${statusTone(wf.status)}`}><span className="oc-dot" />{String(wf.status).toUpperCase()}</span></td>
                        <td data-label="Category">{wf.category || 'unknown'}</td>
                        <td className="oc-num" data-label="Latency">{wf.latencyMs != null ? `${wf.latencyMs} ms` : '—'}</td>
                        <td className="oc-num" data-label="Fail rate">{wf.failureRate != null ? `${wf.failureRate}%` : '—'}</td>
                        <td className="oc-num" data-label="Health">{wf.healthScore != null ? `${wf.healthScore}%` : '—'}</td>
                        <td data-label="Last executed">{wf.lastExecuted ? formatAge(wf.lastExecuted) : 'NOT REPORTED'}</td>
                        <td data-label="Action">
                          <Button
                            size="sm"
                            variant={wf.status === 'running' ? 'secondary' : 'primary'}
                            onClick={async () => {
                              try {
                                await toggleWorkflowStatus(wf.id);
                                const refreshed = await wfQ.refetch();
                                if (refreshed.error) {
                                  showToast(`Workflow command accepted; status verification failed: ${refreshed.error.message}`);
                                  return;
                                }
                                const updated = asList(refreshed.data, ['workflows', 'items', 'data', 'pipelines'])
                                  .map(normalizeWorkflow)
                                  .find((row): row is WorkflowItem => row !== null && row.id === wf.id);
                                if (updated && updated.status !== wf.status) {
                                  showToast(`Workflow status verified: ${wf.name} is now ${updated.status.toUpperCase()}`);
                                } else {
                                  showToast(`Workflow command accepted, but the new status is not yet verified for ${wf.name}`);
                                }
                              } catch (e: any) {
                                showToast(`Toggle FAILED: ${e?.message || 'error'}`);
                              }
                            }}
                            leftIcon={wf.status === 'running' ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                          >
                            {wf.status === 'running' ? 'Pause' : 'Resume'}
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="oc-panel" aria-label="Risk heatmap">
              <div className="oc-panel-head">
                <div>
                  <div className="oc-eyebrow">RISK HEATMAP</div>
                  <h2 className="oc-panel-title">Failure by category</h2>
                </div>
                <span className="oc-panel-note">BACKEND DERIVED</span>
              </div>
              {categoryRows.length ? (
                <div className="oc-heat">
                  {categoryRows.map((row) => {
                    const tone = row.value >= 50 ? 'bad' : row.value >= 20 ? 'warn' : '';
                    return (
                      <div className="oc-heat-row" key={row.name}>
                        <div className="oc-heat-name" title={row.name}>{row.name}</div>
                        <div className="oc-heat-track"><div className={`oc-heat-fill ${tone}`} style={{ width: `${Math.max(2, Math.min(100, row.value))}%` }} /></div>
                        <div className="oc-heat-value">{Math.round(row.value)}%</div>
                      </div>
                    );
                  })}
                  <p className="oc-panel-note">FAILURE RATE WHERE REPORTED; OTHERWISE FAILED SHARE.</p>
                </div>
              ) : (
                <div className="oc-empty">No category failure evidence is exposed by the workflow source.</div>
              )}
            </section>
          </div>
        )}
      </div>
    </PageContainer>
  );
}

export default WorkflowsPage;
