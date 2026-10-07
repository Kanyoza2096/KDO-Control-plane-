import { useMemo } from 'react';
import { ShieldCheck, CircleAlert, CheckCircle2 } from 'lucide-react';
import { PageContainer } from '../../components/layout/PageContainer';
import { buildFinalPlatformGate, FINAL_PLATFORM_CONTRACT } from '../../contracts/finalPlatformCertification';

export function FinalPlatformCertificationPage() {
  const gate = useMemo(() => buildFinalPlatformGate(), []);
  return <PageContainer><div className="kdo-lab-page space-y-5">
    <header className="rounded-3xl border border-cyan-400/15 bg-gradient-to-br from-cyan-400/[.08] via-transparent to-violet-400/[.04] p-5">
      <div className="flex items-start gap-3"><ShieldCheck className="mt-1 h-5 w-5 text-cyan-300"/><div><div className="text-[10px] font-mono uppercase tracking-[.22em] text-cyan-300">KDO / SYSTEM COMMAND CENTER / FINAL GATE</div><h1 className="mt-2 text-2xl font-semibold text-white sm:text-3xl">Platform Certification & Exposure</h1><p className="mt-2 max-w-3xl text-sm leading-6 text-slate-400">The final internal gate for the converged platform. It distinguishes structural convergence from live production proof and never grants customer exposure.</p></div></div>
    </header>
    <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {[
        ['CONTROL PLANE', gate.commandCenter], ['RUNTIME', gate.backendContracts], ['PRODUCTION AUTONOMY', gate.productionAutonomy], ['CUSTOMER EXPOSURE', gate.customerExposure],
      ].map(([label, value]) => <div key={label} className="rounded-2xl border border-white/10 bg-white/[.025] p-4"><div className="text-[9px] font-mono tracking-[.18em] text-slate-600">{label}</div><div className="mt-2 text-sm font-semibold text-white">{value}</div></div>)}
    </section>
    <section className="rounded-2xl border border-amber-400/20 bg-amber-400/[.035] p-5"><div className="flex items-center gap-2 text-xs font-mono uppercase tracking-[.18em] text-amber-300"><CircleAlert className="h-4 w-4"/> Production gate</div><p className="mt-3 text-sm leading-6 text-slate-400">IPC-19 remains NOT_PROVEN until real PostgreSQL concurrency, crash boundaries, multi-instance behavior and provider uncertainty are exercised in a suitable environment. The Command Center must display that state rather than infer a green production posture.</p></section>
    <section className="grid gap-3 lg:grid-cols-2">{gate.evidence.map((x) => <div key={x} className="flex gap-2 rounded-xl border border-white/[.07] bg-white/[.02] p-3 text-xs text-slate-300"><CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-300"/>{x}</div>)}</section>
    <section className="rounded-2xl border border-rose-400/15 bg-rose-400/[.025] p-5"><div className="text-xs font-mono uppercase tracking-[.18em] text-rose-300">Exposure blockers</div><ul className="mt-3 space-y-2 text-sm leading-6 text-slate-400">{gate.blockers.map((x) => <li key={x}>• {x}</li>)}</ul></section>
    <div className="text-[10px] font-mono uppercase tracking-[.16em] text-slate-700">schema: {FINAL_PLATFORM_CONTRACT.schema} · mutation: denied · exposure: not admitted · authority: backend lifecycle only</div>
  </div></PageContainer>;
}
