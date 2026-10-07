import { BadgeCheck, FileSearch, LockKeyhole, UserRound } from 'lucide-react';
import { PageContainer } from '../../components/layout/PageContainer';
import { DECISION_CONTEXT_CONTRACT, DECISION_CONTEXT_INVARIANTS } from '../../contracts/decisionContext';

const sections = [
  ['Principal + session', 'Who is asking, through which trusted session and workspace.', UserRound],
  ['Intent + goal', 'What decision or business goal the operator is considering; not an execution command.', FileSearch],
  ['Evidence + lineage', 'Truth state, evidence references, provenance and source observation time travel with the context.', BadgeCheck],
  ['Governance gates', 'Risk, budget and approval requirements are represented as requirements, not grants.', LockKeyhole],
] as const;

export default function DecisionContextPage() {
  return <PageContainer>
    <div className="space-y-5 pb-8">
      <header className="rounded-2xl border border-cyan-400/15 bg-cyan-400/[0.025] p-4 sm:p-5">
        <div className="font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-cyan-300">{DECISION_CONTEXT_CONTRACT}</div>
        <h1 className="mt-2 text-lg font-semibold text-slate-100">Operator Decision Context</h1>
        <p className="mt-1 max-w-3xl text-xs leading-5 text-slate-500">A canonical handoff package assembled from truth and readiness. It gives governance the context it needs without creating a second authorization or execution path.</p>
      </header>

      <section className="grid gap-3 sm:grid-cols-2">
        {sections.map(([title, description, Icon]) => <div key={title} className="rounded-2xl border border-white/8 bg-white/[0.02] p-4">
          <Icon className="h-4 w-4 text-cyan-300" />
          <div className="mt-3 text-sm font-semibold text-slate-200">{title}</div>
          <p className="mt-1 text-xs leading-5 text-slate-500">{description}</p>
        </div>)}
      </section>

      <section className="rounded-2xl border border-white/8 bg-white/[0.02] p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-sm font-semibold text-slate-200">Context assembly</div>
            <p className="mt-1 text-xs text-slate-500">Truth Assembly → Decision Readiness → Decision Context → authoritative governance.</p>
          </div>
          <span className="rounded-full border border-amber-400/20 bg-amber-400/[0.05] px-2.5 py-1 font-mono text-[9px] font-bold text-amber-300">NO EXECUTION AUTHORITY</span>
        </div>
        <div className="mt-4 grid gap-2 sm:grid-cols-4">
          {['Truth Assembly', 'Decision Readiness', 'Decision Context', 'Backend Governance'].map((step, index) => <div key={step} className="rounded-xl border border-white/7 bg-black/10 p-3">
            <div className="font-mono text-[9px] text-cyan-300">0{index + 1}</div>
            <div className="mt-1 text-xs font-medium text-slate-300">{step}</div>
            <div className="mt-1 text-[10px] text-slate-600">{index === 3 ? 'Authoritative boundary' : 'Command Center projection'}</div>
          </div>)}
        </div>
      </section>

      <section className="rounded-2xl border border-amber-400/15 bg-amber-400/[0.025] p-4 sm:p-5">
        <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300">Governance handoff boundary</div>
        <p className="mt-3 text-xs leading-5 text-slate-400">A complete context can be handed to the authoritative governance interface for an independent authorization decision. Command Center cannot approve the action, create an executable ActionIntent, spend a budget, approve an exception, or dispatch a provider.</p>
      </section>

      <section className="rounded-2xl border border-white/8 bg-white/[0.02] p-4">
        <div className="text-[10px] font-bold uppercase tracking-wider text-cyan-300">Context invariants</div>
        <ul className="mt-3 grid gap-x-6 gap-y-2 sm:grid-cols-2">{DECISION_CONTEXT_INVARIANTS.map((x) => <li key={x} className="text-[11px] leading-5 text-slate-500">• {x}</li>)}</ul>
      </section>
    </div>
  </PageContainer>;
}
