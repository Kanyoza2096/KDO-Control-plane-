import { useCallback, useEffect, useState } from 'react';
import { Activity, CircleAlert, CheckCircle2, RefreshCw, ShieldCheck } from 'lucide-react';
import { PageContainer } from '../../components/layout/PageContainer';
import { api } from '../../lib/apiClient';
import { BACKEND_INTEGRITY_CONTRACT, BACKEND_INTEGRITY_PROBES, buildBackendIntegritySnapshot, type BackendIntegrityProbe, type BackendIntegritySnapshot } from '../../contracts/backendIntegrityOperations';

const classify = (value: unknown): { status: BackendIntegrityProbe['status']; evidence: string[]; blockers: string[] } => value == null
  ? { status: 'UNAVAILABLE', evidence: [], blockers: ['Backend endpoint did not return authoritative data.'] }
  : { status: 'PASS', evidence: ['Authoritative backend response received.'], blockers: [] };

export function BackendIntegrityOperationsPage() {
  const [snapshot, setSnapshot] = useState<BackendIntegritySnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const load = useCallback(async () => {
    setLoading(true);
    const settled = await Promise.allSettled([
      api.getSystemHealth(), api.getDeepHealth(), api.getCommandCenterReadModel(), api.getControlCommands(),
      api.getSystemConnectors(), api.getWorkforceOperationsSources(), api.getAutonomousWorkforceBridgeStatus(),
    ]);
    const results: BackendIntegrityProbe[] = settled.map((result, index) => {
      const spec = BACKEND_INTEGRITY_PROBES[index];
      if (result.status === 'fulfilled') return { ...spec, method: 'GET', ...classify(result.value) };
      return { ...spec, method: 'GET', status: 'UNAVAILABLE', evidence: [], blockers: [result.reason instanceof Error ? result.reason.message : 'Backend request failed.'] };
    });
    setSnapshot(buildBackendIntegritySnapshot(results)); setLoading(false);
  }, []);
  useEffect(() => { void load(); const id = window.setInterval(() => void load(), 30000); return () => window.clearInterval(id); }, [load]);
  return <PageContainer><div className="space-y-5">
    <header className="rounded-3xl border border-indigo-400/15 bg-gradient-to-br from-indigo-400/[.08] via-transparent to-cyan-400/[.04] p-5"><div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between"><div><div className="mb-2 flex items-center gap-2 text-[10px] font-mono uppercase tracking-[.22em] text-indigo-300"><Activity className="h-4 w-4"/> KDO / SYSTEM COMMAND CENTER / PLATFORM INTEGRITY</div><h1 className="text-2xl font-semibold text-white sm:text-3xl">Backend Integrity Operations</h1><p className="mt-2 max-w-3xl text-sm leading-6 text-slate-400">Internal evidence surface for the backend runtime. It verifies that critical contracts are actually reachable and observable before higher-level certification or promotion decisions are trusted.</p></div><button onClick={() => void load()} className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[.04] px-3 py-2 text-xs text-slate-200"><RefreshCw className="h-3.5 w-3.5"/> Refresh probes</button></div></header>
    <section className="grid grid-cols-2 gap-3 lg:grid-cols-5">{[['INTEGRITY',snapshot?.status??(loading?'LOADING':'UNKNOWN')],['PASS',snapshot?.passed??'UNKNOWN'],['FAIL',snapshot?.failed??'UNKNOWN'],['UNAVAILABLE',snapshot?.unavailable??'UNKNOWN'],['MUTATIONS','NOT ADMITTED']].map(([label,data])=><div key={label} className="rounded-2xl border border-white/10 bg-white/[.025] p-4"><div className="text-[9px] font-mono tracking-[.18em] text-slate-600">{label}</div><div className="mt-2 text-sm font-semibold text-white">{String(data)}</div></div>)}</section>
    <section className="rounded-2xl border border-cyan-400/20 bg-cyan-400/[.035] p-4"><div className="flex items-center gap-2 text-xs font-mono uppercase tracking-[.18em] text-cyan-300"><ShieldCheck className="h-4 w-4"/> Integrity boundary</div><p className="mt-3 text-sm leading-6 text-slate-400">A successful probe proves only that one backend contract responded. It does not certify a capability, authorize an action, or grant customer exposure. Failures remain evidence requiring investigation rather than being converted into healthy defaults.</p></section>
    <section className="space-y-2">{snapshot?.probes.map((probe)=><div key={probe.id} className="rounded-2xl border border-white/10 bg-white/[.025] p-4"><div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between"><div><div className="text-sm font-semibold text-white">{probe.name}</div><div className="mt-1 text-[10px] font-mono text-slate-600">GET {probe.endpoint}</div></div><span className={`inline-flex items-center gap-1 rounded-full border px-2 py-1 text-[9px] font-mono ${probe.status==='PASS'?'border-emerald-400/25 bg-emerald-400/10 text-emerald-300':'border-amber-400/25 bg-amber-400/10 text-amber-300'}`}>{probe.status==='PASS'?<CheckCircle2 className="h-3 w-3"/>:<CircleAlert className="h-3 w-3"/>}{probe.status}</span></div><div className="mt-3 text-xs text-slate-500">{probe.evidence.length?probe.evidence.join(' · '):'No authoritative evidence returned.'}</div>{probe.blockers.length>0&&<div className="mt-2 text-xs text-amber-300">{probe.blockers.join(' · ')}</div>}</div>)}</section>
    <section className="rounded-2xl border border-white/10 bg-white/[.025] p-4"><div className="text-xs font-mono uppercase tracking-[.18em] text-slate-300">Hardening evidence required</div><div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">{BACKEND_INTEGRITY_CONTRACT.requiredEvidence.map((x,i)=><div key={x} className="rounded-xl border border-white/[.07] bg-black/15 p-3"><div className="text-[9px] font-mono text-slate-600">0{i+1}</div><div className="mt-1 text-[9px] font-semibold text-slate-200">{x.toUpperCase()}</div></div>)}</div></section>
    <div className="text-[10px] font-mono uppercase tracking-[.16em] text-slate-700">schema: {BACKEND_INTEGRITY_CONTRACT.schema} · authority: backend observation · side effects: none · certification: separate boundary</div>
  </div></PageContainer>;
}
