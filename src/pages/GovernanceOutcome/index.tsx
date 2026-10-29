import { CircleHelp, FileSearch, ShieldAlert, Workflow } from 'lucide-react';
import { PageContainer } from '../../components/layout/PageContainer';
import { GOVERNANCE_OUTCOME_CONTRACT, GOVERNANCE_OUTCOME_INVARIANTS } from '../../contracts/governanceOutcome';

const outcomes = [
  ['ALLOW', 'Authoritative governance allowed the requested operation. This does not prove execution.'],
  ['DENY', 'Authoritative governance rejected the request.'],
  ['REQUIRE_APPROVAL', 'A required approval gate remains unresolved.'],
  ['REQUIRE_MORE_EVIDENCE', 'Governance requires additional evidence before a decision can proceed.'],
  ['HOLD', 'Governance deliberately paused the decision.'],
] as const;

export default function GovernanceOutcomePage() {
  return <PageContainer><div className="space-y-5 pb-8">
    <header className="rounded-2xl border border-emerald-400/15 bg-emerald-400/[0.025] p-4 sm:p-5">
      <div className="font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-emerald-300">{GOVERNANCE_OUTCOME_CONTRACT}</div>
      <h1 className="mt-2 text-lg font-semibold text-slate-100">Governance Outcome</h1>
      <p className="mt-1 max-w-3xl text-xs leading-5 text-slate-500">The return path from authoritative governance into the Command Center. Outcomes are projected with their evidence and freshness; they never become local authorization or execution authority.</p>
    </header>
    <section className="grid gap-3 sm:grid-cols-3">
      {[[ShieldAlert, 'Authority', 'Backend governance remains authoritative'], [FileSearch, 'Evidence', 'Decision time and evidence remain attached'], [Workflow, 'Execution', 'ALLOW is not execution completion']].map(([Icon, title, body]) => <div key={title as string} className="rounded-2xl border border-white/8 bg-white/[0.02] p-4"><Icon className="h-4 w-4 text-emerald-300" /><div className="mt-3 text-sm font-semibold text-slate-200">{title as string}</div><p className="mt-1 text-xs leading-5 text-slate-500">{body as string}</p></div>)}
    </section>
    <section className="rounded-2xl border border-white/8 bg-white/[0.02] p-4 sm:p-5"><div className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">Defined outcome states · not live records</div><div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{outcomes.map(([state, description]) => <div key={state} className="rounded-xl border border-white/7 bg-black/10 p-3"><div className="flex items-center gap-2"><CircleHelp className="h-3.5 w-3.5 text-slate-400" /><span className="font-mono text-[9px] font-bold text-slate-300">{state}</span></div><p className="mt-2 text-[10px] leading-4 text-slate-600">{description}</p></div>)}</div></section>
    <section className="rounded-2xl border border-amber-400/15 bg-amber-400/[0.025] p-4 sm:p-5"><div className="flex flex-wrap items-center justify-between gap-2"><div><div className="text-[10px] font-bold uppercase tracking-wider text-amber-300">Hard boundary</div><p className="mt-2 text-xs leading-5 text-slate-400">An ALLOW outcome means governance permitted the request. It does not mean the Action Kernel dispatched it, a provider accepted it, or verification proved completion.</p></div><span className="rounded-full border border-amber-400/20 bg-amber-400/[0.05] px-2.5 py-1 font-mono text-[9px] font-bold text-amber-300">CC AUTHORITY: NONE</span></div></section>
    <section className="rounded-2xl border border-white/8 bg-white/[0.02] p-4"><div className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">Outcome invariants</div><ul className="mt-3 grid gap-x-6 gap-y-2 sm:grid-cols-2">{GOVERNANCE_OUTCOME_INVARIANTS.map((x) => <li key={x} className="text-[11px] leading-5 text-slate-500">• {x}</li>)}</ul></section>
  </div></PageContainer>;
}
