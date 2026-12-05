import { useMemo, useState } from 'react';
import { PageContainer } from '../../components/layout/PageContainer';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { AwaitingTelemetry } from '../../components/ui/AwaitingTelemetry';
import { EvidenceMetricGrid } from '../../components/ui/EvidenceMetricGrid';
import { useBackendQuery } from '../../hooks/useBackendQuery';
import { api } from '../../lib/apiClient';
import { normalizeRunCollection, type CanonicalRunRecord, type RunStatus } from '../../contracts/runModel';
import { RefreshCw, GitBranch, ShieldCheck, ReceiptText, Ban } from 'lucide-react';
import { runGovernedCommand } from '../../lib/controlPlaneCommands';
import { useStore } from '../../store/useStore';
import { OperationalActivityIndicator } from '../../components/ui/OperationalActivityIndicator';

const STATUS_FILTERS: Array<'ALL' | RunStatus> = ['ALL', 'RUNNING', 'QUEUED', 'SUCCEEDED', 'FAILED', 'DEGRADED', 'UNKNOWN'];

function statusVariant(status: RunStatus) {
  if (status === 'SUCCEEDED') return 'success' as const;
  if (status === 'FAILED' || status === 'TIMED_OUT') return 'danger' as const;
  if (status === 'RUNNING') return 'cyan' as const;
  return 'secondary' as const;
}

function RunRow({ run, onCancel, cancelling }: { run: CanonicalRunRecord; onCancel: (run: CanonicalRunRecord) => void; cancelling: boolean }) {
  const evidence = run.evidence;
  return <div className="rounded-lg border border-slate-800/70 bg-slate-950/30 p-3 font-mono text-xs space-y-2">
    <div className="flex flex-wrap items-center gap-2">
      <span className="font-bold text-slate-200 truncate max-w-[18rem]">{run.workflowName || run.id}</span>
      <Badge variant={statusVariant(run.status)} size="sm">{run.status}</Badge>
      <Badge variant="secondary" size="sm">{run.truth}</Badge>
    </div>
    <div className="grid grid-cols-2 md:grid-cols-5 gap-2 text-[10px]">
      <div><span className="text-slate-600">RUN</span><div className="text-slate-400 truncate">{run.id}</div></div>
      <div><span className="text-slate-600">TRIGGER</span><div className="text-slate-400">{run.trigger || '—'}</div></div>
      <div><span className="text-slate-600">TRANSACTION</span><div className="text-slate-400 truncate">{run.transactionId || '—'}</div></div>
      <div><span className="text-slate-600">STEPS</span><div className="text-slate-400">{run.stepSummary.completed ?? '—'} / {run.stepSummary.total ?? '—'}</div></div>
      <div><span className="text-slate-600">OBSERVED</span><div className="text-slate-400">{run.observedAt || '—'}</div></div>
    </div>
    {run.jobId && run.status === 'QUEUED' && <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/5 pt-2"><span className="text-[10px] text-amber-200/80">Durable job · {run.jobId} · pending cancellation window</span><Button size="sm" variant="outline" disabled={cancelling} onClick={() => onCancel(run)} leftIcon={<Ban className="w-3 h-3" />}>{cancelling ? 'Cancelling…' : 'Cancel pending job'}</Button></div>}
    <div className="flex flex-wrap gap-3 border-t border-white/5 pt-2 text-[10px]">
      <span className={evidence.receiptObserved ? 'text-emerald-300' : 'text-slate-600'}><ReceiptText className="inline w-3 h-3 mr-1" />receipt {evidence.receiptObserved ? 'observed' : 'not observed'}</span>
      <span className={evidence.verificationObserved ? 'text-emerald-300' : 'text-slate-600'}><ShieldCheck className="inline w-3 h-3 mr-1" />verification {evidence.verificationObserved ? 'observed' : 'not observed'}</span>
      <span className={evidence.reconciled ? 'text-emerald-300' : 'text-slate-600'}><GitBranch className="inline w-3 h-3 mr-1" />reconciliation {evidence.reconciled ? 'observed' : 'not observed'}</span>
    </div>
  </div>;
}

export function WorkflowRunsPage() {
  const [filter, setFilter] = useState<'ALL' | RunStatus>('ALL');
  const [cancellingJobId, setCancellingJobId] = useState<string | null>(null);
  const { showToast } = useStore();
  const query = useBackendQuery(['workflow', 'history', 'canonical-runs'], () => api.getWorkflowHistory(), { refetchInterval: 10_000 });
  const snapshot = useMemo(() => normalizeRunCollection(query.data), [query.data]);
  const runs = useMemo(() => filter === 'ALL' ? snapshot.records : snapshot.records.filter((r) => r.status === filter), [filter, snapshot.records]);
  const runningCount = snapshot.records.filter((run) => run.status === 'RUNNING').length;

  const handleCancelPendingJob = async (run: CanonicalRunRecord) => {
    if (!run.jobId || run.status !== 'QUEUED' || cancellingJobId) return;
    setCancellingJobId(run.jobId);
    try {
      const result = await runGovernedCommand('workflow.job.cancel', { job_id: run.jobId });
      if (!result.ok) throw new Error(result.message || 'KCPG did not confirm cancellation');
      showToast(`Pending workflow job ${run.jobId} cancelled. Refreshing authoritative history.`);
      await query.refetch();
    } catch (error) {
      showToast(`Could not cancel ${run.jobId}: ${error instanceof Error ? error.message : 'Unknown error'}`);
      await query.refetch();
    } finally {
      setCancellingJobId((current) => current === run.jobId ? null : current);
    }
  };

  const metrics = useMemo(() => {
    const all = snapshot.records;
    return [
      { label: 'Runs observed', value: all.length || '—', state: all.length ? 'observed' as const : 'unknown' as const, detail: 'authoritative workflow history' },
      { label: 'Running', value: all.filter((r) => r.status === 'RUNNING').length || '—', state: all.length ? 'observed' as const : 'unknown' as const, detail: 'canonical run state' },
      { label: 'Verified evidence', value: all.filter((r) => r.evidence.receiptObserved && r.evidence.verificationObserved).length || '—', state: all.length ? 'observed' as const : 'unknown' as const, detail: 'receipt + verification observed' },
      { label: 'Reconciled', value: all.filter((r) => r.evidence.reconciled).length || '—', state: all.length ? 'observed' as const : 'unknown' as const, detail: 'authoritative reconciliation evidence' },
    ];
  }, [snapshot.records]);

  return <PageContainer>
    <div className="flex flex-wrap items-end justify-between gap-4 pb-3 border-b border-slate-800/80">
      <div>
        <div className="text-[10px] font-mono tracking-[0.22em] text-cyan-400">EXECUTION / CANONICAL RUN MODEL</div>
        <h1 className="mt-1 text-2xl font-bold font-mono text-slate-100">RUN CONTROL</h1>
        <p className="mt-1 text-xs font-mono text-slate-500">One operator run identity across workflow, transaction, steps and evidence. This surface observes execution and can cancel only explicitly identified durable jobs while they remain pending.</p>
      </div>
      <div className="flex flex-wrap items-center gap-2"><OperationalActivityIndicator active={runningCount > 0} available={!query.isError && Boolean(query.data)} label="Workflow execution" activeLabel="EXECUTING" idleLabel="OBSERVED"/><Badge variant={query.isError ? (runs.length ? 'warning' : 'danger') : query.data ? 'success' : 'secondary'} size="md">{query.isError ? (runs.length ? 'STALE SNAPSHOT' : 'BACKEND ERROR') : query.data ? 'LIVE SOURCE' : 'UNKNOWN'}</Badge><Button size="sm" variant="outline" onClick={() => query.refetch()} leftIcon={<RefreshCw className="w-3.5 h-3.5" />}>Refresh</Button></div>
    </div>

    <EvidenceMetricGrid metrics={metrics} />

    <Card variant="glass" className="p-3 mt-4">
      <div className="flex flex-wrap gap-2">
        {STATUS_FILTERS.map((status) => <Button key={status} size="sm" variant={filter === status ? 'cyber' : 'secondary'} onClick={() => setFilter(status)}>{status}</Button>)}
      </div>
    </Card>

    {query.isLoading && !runs.length ? <AwaitingTelemetry label="Loading canonical workflow history" detail="GET /workflow-runs" /> : query.isError && !runs.length ? <AwaitingTelemetry error={query.error?.message} label="Workflow history unavailable" detail="The canonical run projection cannot be proven while its authoritative source is unavailable." /> : runs.length === 0 ? <AwaitingTelemetry label="No run records observed" detail={filter === 'ALL' ? 'Backend returned no supported run collection.' : `No observed runs match ${filter}.`} /> : <Card variant="glass" className="p-4 mt-4">{query.isError && <div className="mb-3 rounded-lg border border-amber-400/20 bg-amber-400/5 p-2 text-[10px] text-amber-200">Refresh failed · retained workflow runs may be stale.</div>}<div className="flex items-center justify-between pb-3 border-b border-white/5"><h2 className="font-mono text-xs font-bold uppercase tracking-wider text-slate-300">Canonical runs</h2><Badge variant="secondary" size="sm">{runs.length}</Badge></div><div className="mt-3 grid gap-2">{runs.slice(0, 100).map((run) => <RunRow key={run.id} run={run} onCancel={handleCancelPendingJob} cancelling={cancellingJobId === run.jobId} />)}</div></Card>}

    <Card variant="glass" className="p-4 mt-4">
      <h2 className="font-mono text-xs font-bold uppercase tracking-wider text-slate-300">Authority boundary</h2>
      <div className="mt-3 flex flex-wrap items-center gap-2 font-mono text-[10px] text-slate-400">
        <span>KCPG</span><span>→</span><span>Action Kernel</span><span>→</span><span>Durable execution</span><span>→</span><span>Provider</span><span>→</span><span>Receipt</span><span>→</span><span>Verification</span><span>→</span><span>Reconciliation</span>
      </div>
      <p className="mt-2 text-[10px] font-mono text-slate-600">Cancellation is offered only when the source supplies an explicit durable job_id and its observed state is pending. Running or terminal work is never presented as cancellable. A run status of SUCCEEDED is not by itself proof of provider receipt, verification, or final reconciled state.</p>
    </Card>
  </PageContainer>;
}
