import { useCallback, useEffect, useMemo, useState } from 'react';
import { Activity, Bot, CheckCircle2, CircleAlert, Gauge, GitBranch, LockKeyhole, RefreshCw, ShieldCheck, Users, Workflow } from 'lucide-react';
import { PageContainer } from '../../components/layout/PageContainer';
import { displayValue } from '../../utils/displayValue';
import { api } from '../../lib/apiClient';
import { buildWorkforceOperationsSnapshot, type WorkforceOperationsSnapshot } from '../../contracts/workforceOperations';

function Pill({ good, children }: { good: boolean; children: React.ReactNode }) {
  return <span className={`kdo-op-pill ${good ? 'good' : 'warn'}`}>{good ? <CheckCircle2 className="h-3 w-3" /> : <CircleAlert className="h-3 w-3" />}{children}</span>;
}

function Panel({ title, eyebrow, icon, children, wide = false }: { title: string; eyebrow?: string; icon: React.ReactNode; children: React.ReactNode; wide?: boolean }) {
  return <section className={`kdo-op-panel ${wide ? 'wide' : ''}`}>
    <div className="kdo-op-panel-head">
      <div><div className="kdo-op-eyebrow">{eyebrow ?? 'RUNTIME SURFACE'}</div><h2>{title}</h2></div>
      <div className="kdo-op-panel-icon">{icon}</div>
    </div>
    {children}
  </section>;
}

const value = displayValue;

export function WorkforceOperationsPage() {
  const [snapshot, setSnapshot] = useState<WorkforceOperationsSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [workerQuery, setWorkerQuery] = useState('');
  const [workerStatus, setWorkerStatus] = useState('ALL');

  const load = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const raw = await api.getWorkforceOperationsSources();
      const next = buildWorkforceOperationsSnapshot(raw.execution, raw.bridge, raw.readModel);
      if (!raw.execution && !raw.bridge && !raw.readModel) throw new Error('No authoritative workforce operation source is available.');
      setSnapshot(next);
    } catch (e) { setError(e instanceof Error ? e.message : 'Workforce operations are unavailable.'); setSnapshot(null); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { void load(); const id = window.setInterval(() => void load(), 20000); return () => window.clearInterval(id); }, [load]);

  const workforce = snapshot?.readModel?.sections?.workforce?.data ?? snapshot?.readModel?.sources?.workforce ?? snapshot?.readModel?.workforce ?? {};
  const workerRosterObserved = Array.isArray(workforce?.workers) || Array.isArray(workforce?.worker_roster);
  const workers: any[] = Array.isArray(workforce?.workers) ? workforce.workers : Array.isArray(workforce?.worker_roster) ? workforce.worker_roster : [];
  const filteredWorkers = workers.filter((worker: any) => {
    const query = workerQuery.trim().toLowerCase();
    const status = String(worker?.status ?? worker?.state ?? worker?.health ?? 'UNKNOWN').toLowerCase();
    const matchesQuery = !query || JSON.stringify(worker).toLowerCase().includes(query);
    const matchesStatus = workerStatus === 'ALL' || status === workerStatus.toLowerCase();
    return matchesQuery && matchesStatus;
  });
  const delegations = Array.isArray(workforce?.delegations) ? workforce.delegations : [];
  const plans = Array.isArray(workforce?.plans) ? workforce.plans : [];
  const decisions = Array.isArray(workforce?.decisions) ? workforce.decisions : [];
  const layers = snapshot?.layers ?? [];
  const bridge = snapshot?.bridge ?? {};

  const metrics = useMemo(() => [
    ['STATE', snapshot?.state ?? (loading ? 'LOADING' : 'UNKNOWN')],
    ['ACTIVE RUNS', snapshot?.activeRuns ?? 'UNKNOWN'],
    ['WORKERS', workerRosterObserved ? workers.length : 'NOT EXPOSED'],
    ['DELEGATIONS', Array.isArray(workforce?.delegations) ? delegations.length : 'NOT EXPOSED'],
    ['CERTIFICATION', snapshot?.certification ?? 'NOT PROVEN'],
  ], [snapshot, loading, workerRosterObserved, workers.length, workforce?.delegations, delegations.length]);

  return <PageContainer>
    <div className="kdo-ops-page">
      <header className="kdo-ops-hero">
        <div className="kdo-ops-hero-glow" aria-hidden="true" />
        <div className="kdo-ops-hero-copy">
          <div className="kdo-op-eyebrow kdo-op-eyebrow-bright"><Bot className="h-3.5 w-3.5" /> KDO / COMMAND CENTER / WORKFORCE</div>
          <div className="kdo-ops-title-row"><h1>Workforce Operations</h1><span className={`kdo-op-state ${snapshot?.state === 'LIVE' ? 'live' : snapshot?.state === 'DEGRADED' ? 'warn' : 'unknown'}`}><span />{snapshot?.state ?? (loading ? 'LOADING' : 'UNKNOWN')}</span></div>
          <p>Observe the AI workforce as a governed runtime—workers, runs, coordination, authority, evidence and autonomy—without creating a second execution plane.</p>
        </div>
        <button onClick={() => void load()} disabled={loading} className="kdo-op-command"><RefreshCw className={loading ? 'animate-spin' : ''} size={14} /> Refresh runtime</button>
      </header>

      <section className="kdo-op-metrics">
        {metrics.map(([label, val], i) => <div key={label} className={`kdo-op-metric ${i === 0 ? 'primary' : ''}`}><span>{label}</span><strong>{value(val)}</strong><small>{i === 0 ? 'authoritative runtime posture' : i === 1 ? 'currently observed' : i === 4 ? 'promotion gate' : 'backend-exposed records'}</small></div>)}
      </section>

      {error && <div className="kdo-op-alert"><CircleAlert size={16} /><div><strong>WORKFORCE TELEMETRY DEGRADED</strong><span>{error}</span></div></div>}

      <section className="kdo-op-chain">
        <div className="kdo-op-chain-head"><div><div className="kdo-op-eyebrow">GOVERNED RUNTIME</div><h2>Operational lineage</h2></div><Workflow size={17} /></div>
        <div className="kdo-op-chain-track">{['OBJECTIVE','WORKER','PLAN','EVIDENCE','DECISION','GOVERNANCE','ACTION','OUTCOME'].map((step, i) => <div key={step} className="kdo-op-chain-step"><span>0{i + 1}</span><b>{step}</b>{i < 7 && <i />}</div>)}</div>
      </section>

      <div className="kdo-op-grid">
        <Panel title="Execution Runtime" eyebrow="EXECUTION PLANE" icon={<Activity size={17} />}>
          <div className="kdo-op-pills"><Pill good={snapshot?.canonicalExecution === true}>Canonical execution: {snapshot?.canonicalExecution === true ? 'YES' : 'NOT PROVEN'}</Pill><Pill good={snapshot?.bootVerified === true}>Boot verified: {snapshot?.bootVerified === true ? 'YES' : 'UNKNOWN'}</Pill><Pill good={snapshot?.parallelExecutionPlane === false}>Parallel plane: {snapshot?.parallelExecutionPlane === false ? 'FENCED' : 'UNKNOWN'}</Pill><Pill good={snapshot?.authorityGranted === false}>Bridge authority: {snapshot?.authorityGranted === false ? 'NOT GRANTED' : 'UNKNOWN'}</Pill></div>
          <div className="kdo-op-list">{layers.length ? layers.map((layer, i) => <div className="kdo-op-list-row" key={i}><span>{value(layer.name ?? layer.layer ?? `Layer ${i + 1}`)}</span><b>{value(layer.status ?? (layer.healthy === false ? 'DEGRADED' : 'OBSERVED'))}</b></div>) : <div className="kdo-op-empty warn">No runtime layer list was exposed. This remains UNKNOWN, not healthy.</div>}</div>
        </Panel>

        <Panel title="Autonomy & Authority" eyebrow="AUTHORITY BOUNDARY" icon={<ShieldCheck size={17} />}>
          <div className="kdo-op-facts"><div><span>Certification</span><b>{value(snapshot?.certification)}</b></div><div><span>Bridge canonical</span><b>{value(bridge?.canonical)}</b></div><div><span>Execution requested</span><b>{value(bridge?.execution_requested_by_bridge)}</b></div><div><span>Authority granted</span><b>{value(bridge?.authority_granted_by_bridge)}</b></div></div>
          <div className="kdo-op-boundary"><LockKeyhole size={14} /><span>Observation does not grant authority. Pause, resume, takeover, budget change and emergency stop require explicit governed commands.</span></div>
        </Panel>

        <Panel title="Workers & Teams" eyebrow="WORKFORCE ROSTER" icon={<Users size={17} />} wide>
          <div className="mb-3 grid grid-cols-1 gap-2 sm:grid-cols-[minmax(0,1fr)_12rem]">
            <label className="block text-xs text-slate-400">
              Search all returned worker fields
              <input aria-label="Search workers" value={workerQuery} onChange={(event) => setWorkerQuery(event.target.value)} placeholder="Name, ID, capability, status…" className="mt-1 w-full rounded-lg border border-white/10 bg-slate-950/60 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-400" />
            </label>
            <label className="block text-xs text-slate-400">
              Status filter
              <select aria-label="Filter workers by status" value={workerStatus} onChange={(event) => setWorkerStatus(event.target.value)} className="mt-1 w-full rounded-lg border border-white/10 bg-slate-950/60 px-3 py-2 text-sm text-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-400">
                <option value="ALL">All statuses</option>
                <option value="active">Active</option>
                <option value="running">Running</option>
                <option value="idle">Idle</option>
                <option value="healthy">Healthy</option>
                <option value="degraded">Degraded</option>
                <option value="failed">Failed</option>
                <option value="offline">Offline</option>
                <option value="unknown">Unknown / missing</option>
              </select>
            </label>
          </div>
          <div className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-400">
            <span>Roster: <strong className="text-slate-200">{workerRosterObserved ? workers.length : 'NOT EXPOSED'}</strong></span>
            <span>Matching: <strong className="text-slate-200">{filteredWorkers.length}</strong></span>
            <span>Completeness: <strong className="text-amber-200">{value(workforce?.complete ?? workforce?.is_complete ?? workforce?.pagination?.complete ?? 'NOT PROVEN')}</strong></span>
            <span>Backend total: <strong className="text-slate-200">{value(workforce?.total ?? workforce?.total_workers ?? workforce?.pagination?.total)}</strong></span>
          </div>
          {filteredWorkers.length ? <div className="kdo-op-worker-list">{filteredWorkers.map((worker: any, i: number) => {
            const workerId = String(worker.worker_id ?? worker.agent_id ?? worker.id ?? worker.uuid ?? `worker-row-${i + 1}`);
            const workerName = String(worker.name ?? worker.display_name ?? worker.worker_id ?? worker.agent_id ?? worker.id ?? `Worker ${i + 1}`);
            const workerState = String(worker.status ?? worker.state ?? worker.health ?? 'UNKNOWN');
            return <details className="kdo-op-worker block" key={workerId + '-' + i}>
              <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="kdo-op-worker-mark"><Users size={14} /></div>
                  <div className="min-w-0"><strong>{workerName}</strong><span>{value(worker.role ?? worker.specialization ?? worker.capability)}</span><span className="break-all text-[10px]">ID: {workerId}</span></div>
                </div>
                <em>{workerState}</em>
              </summary>
              <div className="mt-3 border-t border-white/10 pt-3">
                <div className="mb-2 text-[10px] uppercase tracking-wider text-slate-500">Complete backend worker record — fields preserved</div>
                <pre className="max-h-96 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-slate-950/60 p-3 text-[11px] text-slate-300">{JSON.stringify(worker, null, 2)}</pre>
              </div>
            </details>;
          })}</div> : <div className="kdo-op-empty">{workerRosterObserved ? (workers.length ? 'No workers match the current search and status filters.' : 'The backend explicitly returned an empty worker roster (0 records in this response).') : 'The authoritative read model does not expose a worker roster. No workers are fabricated here.'}</div>}
          {!workerRosterObserved && <div className="mt-2 text-xs text-amber-200">Inventory completeness cannot be certified until the backend exposes a roster and authoritative pagination/total metadata.</div>}
        </Panel>

        <Panel title="Plans, Decisions & Delegation" eyebrow="COORDINATION GRAPH" icon={<GitBranch size={17} />}>
          <div className="kdo-op-mini-grid"><Mini label="PLANS" value={plans.length || 'UNKNOWN'} /><Mini label="DECISIONS" value={decisions.length || 'UNKNOWN'} /><Mini label="DELEGATIONS" value={delegations.length || 'UNKNOWN'} /></div>
          <div className="kdo-op-empty">Coordination becomes authoritative only when workspace-scoped plan, decision and delegation records are exposed by the backend.</div>
        </Panel>

        <Panel title="Backend Evidence" eyebrow="TRUTH LAYER" icon={<Gauge size={17} />} wide>
          <div className="kdo-op-evidence">{(snapshot?.evidence ?? []).map((item) => <div key={item}><CheckCircle2 size={12} />{item}</div>)}{!snapshot?.evidence.length && <span>No backend evidence observed.</span>}</div>
          <div className="kdo-op-source">AUTHORITY <b>backend_observation</b><i /> SIDE EFFECTS <b>false</b><i /> OBSERVED <b>{snapshot?.observedAt ?? '—'}</b></div>
        </Panel>
      </div>
    </div>
  </PageContainer>;
}

function Mini({ label, value }: { label: string; value: React.ReactNode }) { return <div className="kdo-op-mini"><span>{label}</span><strong>{value}</strong></div>; }

export default WorkforceOperationsPage;
