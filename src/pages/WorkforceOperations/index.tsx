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

  const load = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const rawValue = await api.getWorkforceOperationsSources();
      const raw = rawValue && typeof rawValue === 'object' ? rawValue as Record<string, unknown> : {};
      const next = buildWorkforceOperationsSnapshot(raw.execution, raw.bridge, raw.readModel);
      if (!raw.execution && !raw.bridge && !raw.readModel) throw new Error('No authoritative workforce operation source is available.');
      setSnapshot(next);
    } catch (e) { setError(e instanceof Error ? e.message : 'Workforce operations are unavailable.'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { void load(); const id = window.setInterval(() => void load(), 20000); return () => window.clearInterval(id); }, [load]);

  const readModel = snapshot?.readModel as Record<string, any> | null;
  const workforce = readModel?.sections?.workforce?.data ?? readModel?.sources?.workforce ?? readModel?.workforce ?? {};
  const workersExposed = Array.isArray(workforce?.workers) || Array.isArray(workforce?.worker_roster);
  const workers = Array.isArray(workforce?.workers) ? workforce.workers : Array.isArray(workforce?.worker_roster) ? workforce.worker_roster : [];
  const delegationsExposed = Array.isArray(workforce?.delegations);
  const delegations = delegationsExposed ? workforce.delegations : [];
  const plansExposed = Array.isArray(workforce?.plans);
  const plans = plansExposed ? workforce.plans : [];
  const decisionsExposed = Array.isArray(workforce?.decisions);
  const decisions = decisionsExposed ? workforce.decisions : [];
  const budgetsExposed = Array.isArray(workforce?.budgets);
  const workerSourceLabel = workersExposed ? `${workers.length} RECORDS` : 'NOT EXPOSED';
  const coordinationCoverage = [
    { label: 'Worker roster', exposed: workersExposed, count: workers.length },
    { label: 'Plans', exposed: plansExposed, count: plans.length },
    { label: 'Decisions', exposed: decisionsExposed, count: decisions.length },
    { label: 'Delegations', exposed: delegationsExposed, count: delegations.length },
    { label: 'Budgets', exposed: budgetsExposed, count: Array.isArray(workforce?.budgets) ? workforce.budgets.length : 0 },
  ];
  const layers = snapshot?.layers ?? [];
  const bridge = snapshot?.bridge ?? {};

  const metrics = useMemo(() => [
    ['STATE', error ? (snapshot ? 'STALE' : 'UNKNOWN') : snapshot?.state ?? (loading ? 'LOADING' : 'UNKNOWN')],
    ['ACTIVE RUNS', snapshot?.activeRuns ?? 'UNKNOWN'],
    ['WORKERS', workersExposed ? workers.length : 'NOT EXPOSED'],
    ['DELEGATIONS', delegationsExposed ? delegations.length : 'NOT EXPOSED'],
    ['CERTIFICATION', snapshot?.certification ?? 'NOT PROVEN'],
  ], [snapshot, loading, workers.length, delegations.length, workersExposed, delegationsExposed]);

  return <PageContainer>
    <div className="kdo-ops-page">
      <header className="kdo-ops-hero">
        <div className="kdo-ops-hero-glow" aria-hidden="true" />
        <div className="kdo-ops-hero-copy">
          <div className="kdo-op-eyebrow kdo-op-eyebrow-bright"><Bot className="h-3.5 w-3.5" /> KDO / COMMAND CENTER / WORKFORCE</div>
          <div className="kdo-ops-title-row"><h1>Workforce Operations</h1><span className={`kdo-op-state ${error ? 'warn' : snapshot?.state === 'HEALTHY' ? 'live' : snapshot?.state === 'DEGRADED' ? 'warn' : 'unknown'}`}><span />{error ? (snapshot ? 'STALE' : 'UNKNOWN') : snapshot?.state ?? (loading ? 'LOADING' : 'UNKNOWN')}</span></div>
          <p>Observe the AI workforce as a governed runtime—workers, runs, coordination, authority, evidence and autonomy—without creating a second execution plane.</p>
        </div>
        <button onClick={() => void load()} disabled={loading} className="kdo-op-command"><RefreshCw className={loading ? 'animate-spin' : ''} size={14} /> Refresh runtime</button>
      </header>

      <section className="kdo-op-metrics">
        {metrics.map(([label, val], i) => <div key={label} className={`kdo-op-metric ${i === 0 ? 'primary' : ''}`}><span>{label}</span><strong>{value(val)}</strong><small>{i === 0 ? 'authoritative runtime posture' : i === 1 ? 'currently observed' : i === 4 ? 'promotion gate' : 'backend-exposed records'}</small></div>)}
      </section>

      {error && <div role="status" className="kdo-op-alert"><CircleAlert size={16} /><div><strong>{snapshot ? 'WORKFORCE SNAPSHOT STALE' : 'WORKFORCE TELEMETRY UNAVAILABLE'}</strong><span>{snapshot ? `Last successful workforce snapshot retained. ${error}` : error}</span></div></div>}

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

        <Panel title="Workers & Teams" eyebrow="WORKFORCE ROSTER" icon={<Users size={17} />}>
          {workers.length ? <div className="kdo-op-worker-list">{workers.map((worker: any, i: number) => <div className="kdo-op-worker" key={i}><div className="kdo-op-worker-mark"><Users size={14} /></div><div className="min-w-0"><strong>{value(worker.name ?? worker.worker_id ?? worker.id)}</strong><span>{value(worker.role ?? worker.specialization ?? worker.capability)}</span></div><em>{value(worker.status ?? worker.state)}</em></div>)}</div> : <div className="kdo-op-empty">{workersExposed ? 'The authoritative read model returned an empty worker roster.' : 'The authoritative read model does not expose a worker roster.'} No workers are fabricated here.</div>}
        </Panel>

        <Panel title="Agent & Coordination Coverage" eyebrow="CONTRACT AVAILABILITY" icon={<Users size={17} />}>
          <div className="kdo-op-list">
            {coordinationCoverage.map((item) => <div className="kdo-op-list-row" key={item.label}>
              <span>{item.label}</span>
              <b>{item.exposed ? `${item.count} RECORDS` : 'NOT EXPOSED'}</b>
            </div>)}
          </div>
          <div className="kdo-op-empty">An exposed empty collection means zero records were returned. NOT EXPOSED means the backend contract did not provide that collection. These states are intentionally different.</div>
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
