import { useEffect, useMemo, useState } from 'react';
import '../../styles/elite-operations-workspaces.css';
import { PageContainer } from '../../components/layout/PageContainer';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { StatCard } from '../../components/ui/StatCard';
import { AwaitingTelemetry, asList } from '../../components/ui/AwaitingTelemetry';
import { useStore } from '../../store/useStore';
import { api } from '../../lib/apiClient';
import { useBackendQuery } from '../../hooks/useBackendQuery';
import {
  deriveTelemetryLink,
  displayMetric,
  formatAge,
  observeNumber,
  telemetryLabel,
} from '../../lib/observability';
import { GitMerge, Play, Pause, RefreshCw, Clock, Activity } from 'lucide-react';
import type { WorkflowItem } from '../../types';
import { EvidencePageChrome } from '../../components/evidence/EvidencePageChrome';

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

  const handleRefresh = () => {
    wfQ.refetch().then((r) => {
      if (r.error) showToast(`Workflows refresh FAILED: ${r.error.message}`);
      else showToast('Workflows refreshed');
    });
  };

  return (
    <PageContainer>
      <div className="elite-workflow-ops-page space-y-4">
      <EvidencePageChrome
        eyebrow="EXECUTION / WORKFLOWS"
        title="WORKFLOW CONTROL"
        description="Execution pipelines projected from backend records. Missing latency, health, throughput, and failure evidence stays unknown."
        source="GET /workflow/status"
        state={wfQ.isError ? 'ERROR' : workflowSourceObserved ? link === 'live' ? 'LIVE' : 'DEGRADED' : 'UNKNOWN'}
      >
        <div className="flex items-center gap-2 flex-wrap">
          {(['all', 'running', 'paused', 'failed'] as const).map((st) => <Button key={st} size="sm" variant={filter === st ? 'cyber' : 'secondary'} onClick={() => setFilter(st)}>{st.toUpperCase()}</Button>)}
          <Button size="sm" variant="outline" onClick={handleRefresh} leftIcon={<RefreshCw className="w-3.5 h-3.5" />}>Refresh</Button>
        </div>
      </EvidencePageChrome>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-4">
        <StatCard
          label="Running"
          value={workflowSourceObserved ? String(running) : '—'}
          delta={`${workflowSourceObserved ? workflows.length : '—'} total`}
          deltaType="neutral"
          icon={<Play className="w-5 h-5" />}
          live={link === 'live' && workflowSourceObserved}
        />
        <StatCard
          label="Avg latency"
          value={
            avgLatObs.value != null ? `${displayMetric(avgLatObs)} ms` : '—'
          }
          delta={workflowSourceObserved ? "from workflow rows" : "source unknown"}
          deltaType="neutral"
          icon={<Clock className="w-5 h-5" />}
          live={link === 'live' && avgLatObs.value != null}
        />
        <StatCard
          label="Avg p95"
          value={p95Obs.value != null ? `${displayMetric(p95Obs)} ms` : '—'}
          delta="when backend provides p95"
          deltaType="neutral"
          icon={<Activity className="w-5 h-5" />}
          live={link === 'live' && p95Obs.value != null}
        />
        <StatCard
          label="Failed / fail rate"
          value={
            workflowSourceObserved
              ? `${failed}${failObs.value != null ? ` · ${displayMetric(failObs, { digits: 1 })}%` : ''}`
              : '—'
          }
          delta={failed > 0 ? 'needs attention' : workflowSourceObserved ? 'from backend list' : 'source unknown'}
          deltaType={failed > 0 ? 'negative' : 'neutral'}
          icon={<Pause className="w-5 h-5" />}
          glow={failed > 0 ? 'rose' : 'none'}
          live={link === 'live' && workflowSourceObserved}
        />
      </div>

      {wfQ.isLoading && workflows.length === 0 && (
        <div className="mt-4">
          <AwaitingTelemetry label="Loading workflows" detail="GET /workflow/status" />
        </div>
      )}
      {wfQ.isError && workflows.length === 0 && (
        <div className="mt-4">
          <AwaitingTelemetry error={wfQ.error?.message || 'Workflows endpoint unreachable'} />
        </div>
      )}
      {!wfQ.isLoading && !wfQ.isError && filtered.length === 0 && (
        <div className="mt-4">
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
        </div>
      )}

      {filtered.length > 0 && (
        <Card variant="glass" className="p-4 space-y-3 mt-4">
          <div className="flex items-center justify-between pb-2 border-b border-white/5">
            <h2 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-300">
              Pipelines ({filtered.length})
            </h2>
          </div>

          <div className="space-y-3">
            {filtered.map((wf) => (
              <div
                key={wf.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-xl bg-slate-950/50 border border-slate-800/80"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-sm text-slate-100 font-mono">
                      {wf.name}
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-slate-900 text-slate-400 border border-white/5 font-mono">
                      {wf.category}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-400 font-mono">
                    <span>
                      Runtime:{' '}
                      <strong className="text-cyan-400">{wf.runtime || '—'}</strong>
                    </span>
                    <span>
                      Throughput:{' '}
                      <strong className="text-slate-200">{wf.throughput || '—'}</strong>
                    </span>
                    <span>
                      Latency:{' '}
                      <strong className="text-emerald-400">
                        {wf.latencyMs != null ? `${wf.latencyMs} ms` : '—'}
                      </strong>
                    </span>
                    <span>
                      p95:{' '}
                      <strong className="text-slate-200">
                        {wf.p95Ms != null ? `${wf.p95Ms} ms` : '—'}
                      </strong>
                    </span>
                    <span>
                      Fail rate:{' '}
                      <strong className="text-slate-200">
                        {wf.failureRate != null ? `${wf.failureRate}%` : '—'}
                      </strong>
                    </span>
                    <span>
                      Health:{' '}
                      <strong className="text-purple-400">
                        {wf.healthScore != null ? `${wf.healthScore}%` : '—'}
                      </strong>
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <Badge
                    variant={
                      wf.status === 'running'
                        ? 'success'
                        : wf.status === 'failed'
                          ? 'error'
                          : 'default'
                    }
                  >
                    {String(wf.status).toUpperCase()}
                  </Badge>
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
                    leftIcon={
                      wf.status === 'running' ? (
                        <Pause className="w-3.5 h-3.5" />
                      ) : (
                        <Play className="w-3.5 h-3.5" />
                      )
                    }
                  >
                    {wf.status === 'running' ? 'Pause' : 'Resume'}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
      </div>
    </PageContainer>
  );
}

export default WorkflowsPage;
