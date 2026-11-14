import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BadgeCheck, CheckCircle2, CircleAlert, RefreshCw, ShieldCheck } from 'lucide-react';
import { PageContainer } from '../../components/layout/PageContainer';
import { api } from '../../lib/apiClient';
import { useStore } from '../../store/useStore';
import { BentoGrid, BentoItem } from '../../components/layout/BentoGrid';
import { buildCertificationSnapshot, CERTIFICATION_CONTRACT, type CertificationSnapshot } from '../../contracts/certificationOperations';

const v = (x: unknown) => x == null || x === '' ? 'UNKNOWN' : String(x);
const valid = (x: any) => x != null && typeof x === 'object' && x.ok !== false && typeof x.error !== 'string';
const listValid = (x: any) => valid(x) && (Array.isArray(x) || Array.isArray(x.commands) || Array.isArray(x.items) || Array.isArray(x.data));

export function CertificationOperationsPage() {
  const workspaceId = useStore((state) => state.workspaceId);
  const requestVersion = useRef(0);
  const rawSnapshot = useRef<any>({ readModel: null, capabilities: null, test: null, failures: null, governance: null, execution: null, intelligence: null });
  const [snap, setSnap] = useState<CertificationSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastCompleteRead, setLastCompleteRead] = useState<string>();
  const [lastPartialRead, setLastPartialRead] = useState<string>();

  const load = useCallback(async () => {
    const requestedWorkspace = workspaceId;
    const version = ++requestVersion.current;
    if (!requestedWorkspace) {
      setLoading(false);
      setError('Select a workspace before loading certification evidence.');
      return;
    }

    setLoading(true);
    const results = await Promise.allSettled([
      api.getCommandCenterReadModel(),
      api.getControlCommands(),
      api.getFailureRecoveryContract(),
      api.getGovernanceOperationsSources(),
      api.getExecutionOperationsSources(),
      api.getIntelligenceLearningSources(),
    ]);
    if (version !== requestVersion.current || useStore.getState().workspaceId !== requestedWorkspace) return;

    const [read, caps, fail, gov, exec, intel] = results;
    const flags = [
      read.status === 'fulfilled' && valid(read.value),
      caps.status === 'fulfilled' && listValid(caps.value),
      fail.status === 'fulfilled' && valid(fail.value),
      gov.status === 'fulfilled' && valid(gov.value),
      exec.status === 'fulfilled' && valid(exec.value),
      intel.status === 'fulfilled' && valid(intel.value),
    ];
    const labels = ['command center read model', 'command registry', 'recovery contract', 'governance evidence', 'execution evidence', 'intelligence evidence'];
    const errors = labels.filter((_, index) => !flags[index]);

    if (flags[0]) rawSnapshot.current.readModel = read.status === 'fulfilled' ? read.value : rawSnapshot.current.readModel;
    if (flags[1]) rawSnapshot.current.capabilities = caps.status === 'fulfilled' ? caps.value : rawSnapshot.current.capabilities;
    if (flags[2]) rawSnapshot.current.failures = fail.status === 'fulfilled' ? fail.value : rawSnapshot.current.failures;
    if (flags[3]) rawSnapshot.current.governance = gov.status === 'fulfilled' ? gov.value : rawSnapshot.current.governance;
    if (flags[4]) rawSnapshot.current.execution = exec.status === 'fulfilled' ? exec.value : rawSnapshot.current.execution;
    if (flags[5]) rawSnapshot.current.intelligence = intel.status === 'fulfilled' ? intel.value : rawSnapshot.current.intelligence;

    if (flags.some(Boolean)) setSnap(buildCertificationSnapshot(rawSnapshot.current));
    const readAt = new Date().toISOString();
    if (errors.length === 0) {
      setLastCompleteRead(readAt);
      setLastPartialRead(undefined);
      setError(null);
    } else {
      setLastPartialRead(readAt);
      setError('Partial certification refresh. Unavailable sources: ' + errors.join(', ') + '. Last-known workspace evidence is retained when available; missing evidence remains UNKNOWN.');
    }
    setLoading(false);
  }, [workspaceId]);

  useEffect(() => {
    requestVersion.current += 1;
    rawSnapshot.current = { readModel: null, capabilities: null, test: null, failures: null, governance: null, execution: null, intelligence: null };
    setSnap(null);
    setError(null);
    setLastCompleteRead(undefined);
    setLastPartialRead(undefined);
    void load();
    const id = window.setInterval(() => void load(), 30_000);
    return () => {
      window.clearInterval(id);
      requestVersion.current += 1;
    };
  }, [load]);

  const ready = useMemo(() => snap?.gates.filter((gate) => gate.status === 'READY').length ?? 0, [snap]);

  return <PageContainer><div className="kdo-lab-page space-y-5">
    <header className="rounded-3xl border border-emerald-400/15 bg-gradient-to-br from-emerald-400/[.08] via-transparent to-cyan-400/[.04] p-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div><div className="mb-2 flex items-center gap-2 text-[10px] font-mono uppercase tracking-[.22em] text-emerald-300"><BadgeCheck className="h-4 w-4"/> KDO / SYSTEM COMMAND CENTER / CERTIFICATION</div><h1 className="text-2xl font-semibold text-white sm:text-3xl">Certification Operations</h1><p className="mt-2 max-w-3xl text-sm leading-6 text-slate-400">Evidence control plane for proving whether a capability satisfies operational, recovery, governance, execution, outcome and learning requirements. This surface never grants certification or customer exposure by itself.</p></div>
        <button onClick={() => void load()} disabled={loading} className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[.04] px-3 py-2 text-xs text-slate-200 disabled:opacity-50"><RefreshCw className="h-3.5 w-3.5"/> {loading ? 'Refreshing…' : 'Refresh evidence'}</button>
      </div>
    </header>
    {error && <div role="status" className="rounded-2xl border border-amber-400/20 bg-amber-400/[.04] p-4 text-xs text-amber-200">{error}{lastCompleteRead && <span className="block mt-1 text-[10px] text-amber-200/70">Last complete read: {new Date(lastCompleteRead).toLocaleString()}</span>}{lastPartialRead && <span className="block mt-1 text-[10px] text-amber-200/70">Latest partial read: {new Date(lastPartialRead).toLocaleString()}</span>}</div>}
    <BentoGrid className="grid-cols-2 lg:grid-cols-4 md:auto-rows-[130px]" aria-label="Certification overview">
      {[['STATUS', snap?.status ?? (loading ? 'LOADING' : 'UNKNOWN')], ['GATES READY', (ready + '/' + (snap?.gates.length ?? 6))], ['CAPABILITIES', snap?.capabilityCount ?? 'UNKNOWN'], ['CUSTOMER EXPOSURE', 'NOT GRANTED']].map(([label, data]) => <BentoItem key={label} span="stat"><div className="h-full rounded-2xl border border-white/10 bg-white/[.025] p-4"><div className="text-[9px] font-mono tracking-[.18em] text-slate-600">{label}</div><div className="mt-2 text-sm font-semibold text-white">{v(data)}</div></div></BentoItem>)}
    </BentoGrid>
    <section className="rounded-2xl border border-amber-400/20 bg-amber-400/[.035] p-4"><div className="flex items-center gap-2 text-xs font-mono uppercase tracking-[.18em] text-amber-300"><ShieldCheck className="h-4 w-4"/> Certification boundary</div><p className="mt-3 text-sm leading-6 text-slate-400">A capability is not certified merely because its command exists, tests pass, or the dashboard appears healthy. Certification requires authoritative evidence across every required gate and a durable backend lifecycle decision.</p></section>
    <div className="grid gap-3 lg:grid-cols-2">{snap?.gates.map((gate) => <section key={gate.id} className="rounded-2xl border border-white/10 bg-white/[.025] p-4"><div className="flex items-start justify-between gap-3"><div><div className="text-sm font-semibold text-white">{gate.name}</div><div className="mt-1 text-[10px] font-mono text-slate-600">{gate.id}</div></div><span className={`inline-flex items-center gap-1 rounded-full border px-2 py-1 text-[9px] font-mono ${gate.status === 'READY' ? 'border-emerald-400/25 bg-emerald-400/10 text-emerald-300' : 'border-amber-400/25 bg-amber-400/10 text-amber-300'}`}>{gate.status === 'READY' ? <CheckCircle2 className="h-3 w-3"/> : <CircleAlert className="h-3 w-3"/>}{gate.status}</span></div><div className="mt-4 text-xs text-slate-500">Evidence: {gate.evidence.length ? gate.evidence.join(' · ') : 'NONE'}</div>{gate.blockers.length > 0 && <div className="mt-3 text-xs text-amber-300">Blocker: {gate.blockers.join(' · ')}</div>}</section>)}</div>
    <section className="rounded-2xl border border-white/10 bg-white/[.025] p-4"><div className="text-xs font-mono uppercase tracking-[.18em] text-slate-300">Required certification sequence</div><div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">{['IMPLEMENTED','TESTED','RECOVERY PROVEN','GOVERNED','EXECUTION VERIFIED','OUTCOME EVIDENCE','LEARNING EVIDENCE','CERTIFICATION DECISION'].map((step,index)=><div key={step} className="rounded-xl border border-white/[.07] bg-black/15 p-3"><div className="text-[9px] font-mono text-slate-600">0{index+1}</div><div className="mt-1 text-[9px] font-semibold text-slate-200">{step}</div></div>)}</div></section>
    <div className="text-[10px] font-mono uppercase tracking-[.16em] text-slate-700">schema: {CERTIFICATION_CONTRACT.schema} · authority: backend evidence · side effects: none · promotion: separate boundary</div>
  </div></PageContainer>;
}
