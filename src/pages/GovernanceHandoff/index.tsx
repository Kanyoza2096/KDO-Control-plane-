import { ArrowRight, FileCheck2, GitBranch, ShieldCheck } from 'lucide-react';
import { PageContainer } from '../../components/layout/PageContainer';
import { GOVERNANCE_HANDOFF_CONTRACT, GOVERNANCE_HANDOFF_INVARIANTS } from '../../contracts/governanceHandoff';

const stages = [
  ['01', 'Decision Context', 'Complete principal, session, intent, truth, evidence and governance requirements.'],
  ['02', 'Handoff Package', 'Create a traceable request with workspace, evidence and lineage references.'],
  ['03', 'Backend Governance', 'The authoritative subsystem independently evaluates authorization.'],
  ['04', 'Canonical Execution', 'Only the platform execution authority can create and dispatch executable work.'],
] as const;

export default function GovernanceHandoffPage() {
  return <PageContainer><div className="space-y-5 pb-8">
    <header className="rounded-2xl border border-violet-400/15 bg-violet-400/[0.025] p-4 sm:p-5">
      <div className="font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-violet-300">{GOVERNANCE_HANDOFF_CONTRACT}</div>
      <h1 className="mt-2 text-lg font-semibold text-slate-100">Governance Handoff</h1>
      <p className="mt-1 max-w-3xl text-xs leading-5 text-slate-500">A typed boundary between the operator decision context and the authoritative governance subsystem. The Command Center prepares, traces and displays the handoff; it does not authorize or execute it.</p>
    </header>
    <section className="grid gap-3 sm:grid-cols-3">{[
      [ShieldCheck, 'Authority boundary', 'Command Center authority: NONE'],
      [FileCheck2, 'Evidence continuity', 'Evidence and lineage remain attached'],
      [GitBranch, 'Execution continuity', 'Governance → Action Kernel → Connector remains canonical'],
    ].map(([Icon, title, body]) => <div key={title as string} className="rounded-2xl border border-white/8 bg-white/[0.02] p-4"><Icon className="h-4 w-4 text-violet-300" /><div className="mt-3 text-sm font-semibold text-slate-200">{title as string}</div><p className="mt-1 text-xs leading-5 text-slate-500">{body as string}</p></div>)}</section>
    <section className="rounded-2xl border border-white/8 bg-white/[0.02] p-4 sm:p-5"><div className="text-[10px] font-bold uppercase tracking-wider text-violet-300">Canonical handoff</div><div className="mt-4 grid gap-2 sm:grid-cols-4">{stages.map(([number, title, description], index) => <div key={title} className="relative rounded-xl border border-white/7 bg-black/10 p-3"><div className="font-mono text-[9px] text-violet-300">{number}</div><div className="mt-1 text-xs font-medium text-slate-300">{title}</div><p className="mt-1 text-[10px] leading-4 text-slate-600">{description}</p>{index < stages.length - 1 && <ArrowRight className="absolute -right-3 top-5 hidden h-4 w-4 text-slate-700 sm:block" />}</div>)}</div></section>
    <section className="rounded-2xl border border-amber-400/15 bg-amber-400/[0.025] p-4 sm:p-5"><div className="flex flex-wrap items-center justify-between gap-2"><div><div className="text-[10px] font-bold uppercase tracking-wider text-amber-300">Hard boundary</div><p className="mt-2 text-xs leading-5 text-slate-400">A handoff receipt proves only that the authoritative interface received the package. It does not mean ALLOW, approval, execution, provider acceptance or completion.</p></div><span className="rounded-full border border-amber-400/20 bg-amber-400/[0.05] px-2.5 py-1 font-mono text-[9px] font-bold text-amber-300">NO AUTHORIZATION IN CC</span></div></section>
    <section className="rounded-2xl border border-white/8 bg-white/[0.02] p-4"><div className="text-[10px] font-bold uppercase tracking-wider text-violet-300">Boundary invariants</div><ul className="mt-3 grid gap-x-6 gap-y-2 sm:grid-cols-2">{GOVERNANCE_HANDOFF_INVARIANTS.map((x) => <li key={x} className="text-[11px] leading-5 text-slate-500">• {x}</li>)}</ul></section>
  </div></PageContainer>;
}
