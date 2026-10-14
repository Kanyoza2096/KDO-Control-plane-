import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, CircleAlert, FlaskConical, LockKeyhole, Play, RefreshCw, ShieldAlert, ShieldCheck, XCircle } from 'lucide-react';
import { PageContainer } from '../../components/layout/PageContainer';
import { api } from '../../lib/apiClient';
import { runGovernedCommand } from '../../lib/controlPlaneCommands';
import { FAILURE_SCENARIOS, type FailureRecoveryContract, type FailureRun, type FailureScenario, type FailureRecoveryStatus } from '../../contracts/failureRecovery';

type LoadState = 'loading' | 'ready' | 'unavailable' | 'error';

function tone(status: FailureRecoveryStatus | 'NOT_READY') {
  if (['VERIFIED'].includes(status)) return 'border-emerald-400/25 bg-emerald-400/10 text-emerald-300';
  if (['FAILED', 'ESCALATED'].includes(status)) return 'border-rose-400/25 bg-rose-400/10 text-rose-300';
  if (['RUNNING', 'DETECTED', 'CLASSIFIED', 'CONTAINED', 'RECOVERING'].includes(status)) return 'border-amber-400/25 bg-amber-400/10 text-amber-300';
  if (['UNAVAILABLE', 'INCONCLUSIVE'].includes(status)) return 'border-violet-400/25 bg-violet-400/10 text-violet-300';
  return 'border-white/10 bg-white/[0.03] text-slate-500';
}

function icon(status: FailureRecoveryStatus | 'NOT_READY') {
  if (status === 'VERIFIED') return <CheckCircle2 className="h-4 w-4" />;
  if (['FAILED', 'ESCALATED'].includes(status)) return <XCircle className="h-4 w-4" />;
  if (status === 'NOT_READY' || status === 'UNAVAILABLE') return <CircleAlert className="h-4 w-4" />;
  return <AlertTriangle className="h-4 w-4" />;
}

export function FailureRecoveryLabPage() {
  const [contract, setContract] = useState<FailureRecoveryContract | null>(null);
  const [loadState, setLoadState] = useState<LoadState>('loading');
  const [runs, setRuns] = useState<FailureRun[]>([]);
  const [running, setRunning] = useState<string | null>(null);
  const [message, setMessage] = useState<string>('');

  const load = useCallback(async () => {
    setLoadState('loading'); setMessage('');
    try {
      const [rawContract, rawRuns] = await Promise.all([api.getFailureRecoveryContract(), api.getFailureRecoveryRuns()]);
      const normalized: FailureRecoveryContract = {
        schema: rawContract?.schema === 'KDO.FailureRecoveryContract/v1' ? rawContract.schema : 'KDO.FailureRecoveryContract/v1',
        available: rawContract?.available === true,
        environment: rawContract?.environment ?? 'unknown',
        injectionEnabled: rawContract?.injectionEnabled === true,
        productionInjectionAllowed: rawContract?.productionInjectionAllowed === true,
        scenarios: Array.isArray(rawContract?.scenarios) ? rawContract.scenarios : [],
        activeRuns: Array.isArray(rawContract?.activeRuns) ? rawContract.activeRuns : [],
        warnings: Array.isArray(rawContract?.warnings) ? rawContract.warnings : [],
        authority: 'backend',
      };
      setContract(normalized);
      setRuns(Array.isArray(rawRuns?.runs) ? rawRuns.runs : Array.isArray(rawRuns) ? rawRuns : normalized.activeRuns);
      setLoadState(normalized.available ? 'ready' : 'unavailable');
    } catch (error) {
      setContract(null); setRuns([]); setLoadState('unavailable');
      setMessage(error instanceof Error ? error.message : 'Failure/recovery backend contract is unavailable.');
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const mergedScenarios = useMemo(() => FAILURE_SCENARIOS.map((local) => {
    const backend = contract?.scenarios?.find((item) => item.id === local.id || item.failureMode === local.failureMode);
    return backend ? { ...local, ...backend, available: backend.available !== false } : { ...local, available: false, unavailableReason: 'Backend has not registered this injection scenario.' };
  }), [contract]);

  const execute = async (scenario: FailureScenario) => {
    if (!contract?.available || !contract.injectionEnabled || scenario.available !== true) return;
    setRunning(scenario.id); setMessage('');
    try {
      const result = await runGovernedCommand('failure.scenario.execute', {
        scenario_id: scenario.backendScenarioId ?? scenario.id,
        safety_class: scenario.safetyClass,
        confirmation: 'operator_requested_failure_injection',
      });
      if (!result.ok) throw new Error(result.message);
      const run = (result as unknown as { run?: FailureRun }).run;
      if (run) setRuns((current) => [run, ...current.filter((item) => item.runId !== run.runId)]);
      void load();
      setMessage(`Failure injection accepted by backend for ${scenario.name}.`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Backend rejected the failure injection.');
    } finally { setRunning(null); }
  };

  const recover = async (run: FailureRun) => {
    try {
      const result = await runGovernedCommand('failure.run.recover', { run_id: run.runId, operator_requested: true });
      if (!result.ok) throw new Error(result.message);
      if (result.ok) void load();
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Recovery request failed.'); }
  };

  const verify = async (run: FailureRun) => {
    try {
      const result = await runGovernedCommand('failure.run.verify', { run_id: run.runId });
      if (!result.ok) throw new Error(result.message);
      void load();
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Verification request failed.'); }
  };

  const activeCount = runs.filter((run) => !['VERIFIED', 'FAILED', 'INCONCLUSIVE'].includes(run.status)).length;
  const verifiedCount = runs.filter((run) => run.status === 'VERIFIED').length;
  const availableCount = mergedScenarios.filter((scenario) => scenario.available).length;

  return <PageContainer><div className="kdo-lab-page space-y-5">
    <header className="rounded-3xl border border-rose-400/15 bg-gradient-to-br from-rose-400/[0.08] via-transparent to-amber-400/[0.05] p-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div><div className="mb-2 flex items-center gap-2 text-[10px] font-mono uppercase tracking-[.22em] text-rose-300"><FlaskConical className="h-4 w-4" /> KDO / SYSTEM COMMAND CENTER / FAILURE & RECOVERY</div><h1 className="text-2xl font-semibold text-white sm:text-3xl">Failure & Recovery Lab</h1><p className="mt-2 max-w-3xl text-sm leading-6 text-slate-400">Deliberately exercise bounded failure modes, then prove detection, containment, recovery and verification against the real KDO runtime. This surface never treats a local UI simulation as backend evidence.</p></div>
        <button onClick={() => void load()} className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-slate-200 hover:bg-white/[0.08]"><RefreshCw className="h-3.5 w-3.5" /> Refresh contract</button>
      </div>
    </header>

    <section className="grid grid-cols-2 gap-3 lg:grid-cols-5"><Metric label="BACKEND" value={loadState === 'ready' ? 'READY' : 'UNAVAILABLE'} /><Metric label="SCENARIOS" value={`${availableCount}/${mergedScenarios.length}`} /><Metric label="ACTIVE RUNS" value={activeCount} /><Metric label="VERIFIED" value={verifiedCount} /><Metric label="ENVIRONMENT" value={contract?.environment ?? 'UNKNOWN'} /></section>

    <section className="rounded-2xl border border-amber-400/20 bg-amber-400/[0.035] p-4"><div className="flex gap-3"><ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" /><div><div className="text-[10px] font-mono uppercase tracking-[.18em] text-amber-300">Hard safety boundary</div><p className="mt-1 text-xs leading-5 text-slate-400">Failure injection is a governed mutation. The backend must authorize the scenario, target a non-production/safe boundary where required, create a durable run, and own the evidence. The Control Plane does not fabricate availability and will not enable a scenario merely because it appears in the catalog.</p>{contract?.warnings?.map((warning) => <div key={warning} className="mt-2 text-xs text-amber-200">{warning}</div>)}{message && <div className="mt-3 rounded-xl border border-white/10 bg-black/20 p-3 text-xs text-slate-300">{message}</div>}</div></div></section>

    <section className="rounded-2xl border border-cyan-400/15 bg-cyan-400/[0.025] p-4"><div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[.18em] text-cyan-300"><ShieldCheck className="h-4 w-4" /> Recovery proof chain</div><div className="mt-3 grid gap-2 sm:grid-cols-7">{['FAILURE', 'DETECT', 'CLASSIFY', 'CONTAIN', 'RECOVER / ESCALATE', 'VERIFY', 'RECORD EVIDENCE'].map((step, index) => <div key={step} className="rounded-xl border border-white/[0.07] bg-black/15 p-3"><div className="text-[9px] font-mono text-slate-600">0{index + 1}</div><div className="mt-1 text-[10px] font-semibold text-slate-200">{step}</div></div>)}</div></section>

    <section className="space-y-2">{mergedScenarios.map((scenario) => { const related = runs.find((run) => run.scenarioId === scenario.id); const available = contract?.available === true && contract.injectionEnabled && scenario.available === true; return <article key={scenario.id} className="rounded-2xl border border-white/10 bg-white/[0.025] p-4"><div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><span className="text-sm font-semibold text-white">{scenario.name}</span><span className="rounded-full border border-white/10 px-2 py-1 text-[9px] font-mono uppercase tracking-wider text-slate-500">{scenario.targetDomain}</span><span className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-1 text-[9px] font-mono uppercase tracking-wider ${available ? 'border-emerald-400/20 bg-emerald-400/[0.06] text-emerald-300' : 'border-white/10 bg-white/[0.03] text-slate-600'}`}>{available ? 'BACKEND ENABLED' : 'NOT ADMITTED'}</span></div><p className="mt-2 text-xs leading-5 text-slate-500">{scenario.purpose}</p><div className="mt-2 text-[10px] font-mono text-slate-600">safety: {scenario.safetyClass} · authority: {scenario.requiredAuthority}</div>{!available && <div className="mt-2 text-xs text-slate-600">{scenario.unavailableReason ?? 'Backend has not admitted this scenario.'}</div>}</div><button onClick={() => void execute(scenario)} disabled={!available || running !== null} className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-rose-400/20 bg-rose-400/[0.06] px-3 py-2 text-xs text-rose-200 hover:bg-rose-400/[0.1] disabled:cursor-not-allowed disabled:opacity-40"><LockKeyhole className="h-3.5 w-3.5" />{running === scenario.id ? 'Injecting…' : 'Inject failure'}</button></div>{related && <div className="mt-4 grid gap-3 border-t border-white/[0.07] pt-3 md:grid-cols-4"><Meta label="Run" value={related.runId} /><Meta label="State" value={related.status} badge={related.status} /><Meta label="Phase" value={related.phase} /><Meta label="Evidence" value={related.evidence.length ? related.evidence.join(', ') : 'No evidence observed'} /><div className="md:col-span-4 flex flex-wrap gap-2">{['RECOVERING', 'DETECTED', 'CLASSIFIED', 'CONTAINED'].includes(related.status) && <button onClick={() => void recover(related)} className="inline-flex items-center gap-2 rounded-lg border border-amber-400/20 bg-amber-400/[0.06] px-2.5 py-1.5 text-[10px] text-amber-200"><Play className="h-3 w-3" /> Request recovery</button>}<button onClick={() => void verify(related)} disabled={!['RECOVERING', 'CONTAINED', 'ESCALATED', 'FAILED', 'INCONCLUSIVE'].includes(related.status)} className="inline-flex items-center gap-2 rounded-lg border border-cyan-400/20 bg-cyan-400/[0.06] px-2.5 py-1.5 text-[10px] text-cyan-200 disabled:opacity-40"><CheckCircle2 className="h-3 w-3" /> Verify recovery</button></div></div>}</article>; })}</section>

    <section className="grid gap-4 lg:grid-cols-3"><Foundation title="No false success" text="A 2xx response or accepted injection request is not recovery proof. The run remains unresolved until authoritative evidence verifies the expected state." /><Foundation title="No production chaos" text="Production failure injection is denied unless the backend explicitly advertises and authorizes it. Simulation, sandbox and staging-only scenarios remain visibly distinct." /><Foundation title="Evidence becomes certification input" text="Verified failure/recovery runs later feed capability certification. A failure is useful evidence when the system detects, contains and recovers it predictably." /></section>
    <div className="text-[10px] font-mono uppercase tracking-[.16em] text-slate-700">Contract state: {loadState} · authority: backend · schema: KDO.FailureRecoveryContract/v1</div>
  </div></PageContainer>;
}

function Metric({ label, value }: { label: string; value: string | number }) { return <div className="rounded-2xl border border-white/10 bg-white/[0.025] p-4"><div className="text-[9px] font-mono uppercase tracking-[.16em] text-slate-500">{label}</div><div className="mt-2 truncate text-xl font-semibold text-white">{value}</div></div>; }
function Meta({ label, value, badge }: { label: string; value: string; badge?: FailureRecoveryStatus }) { return <div><div className="text-[9px] font-mono uppercase tracking-[.16em] text-slate-600">{label}</div><div className="mt-1 break-words text-xs text-slate-300">{badge ? <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-1 text-[9px] font-mono ${tone(badge)}`}>{icon(badge)}{value}</span> : value}</div></div>; }
function Foundation({ title, text }: { title: string; text: string }) { return <div className="rounded-2xl border border-violet-400/10 bg-violet-400/[0.025] p-4"><div className="text-xs font-mono uppercase tracking-[.16em] text-violet-300">{title}</div><p className="mt-2 text-sm leading-6 text-slate-400">{text}</p></div>; }
