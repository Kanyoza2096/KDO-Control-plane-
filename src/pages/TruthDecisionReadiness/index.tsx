import { Eye, Search, ShieldCheck, XCircle } from 'lucide-react';
import { PageContainer } from '../../components/layout/PageContainer';
import { TRUTH_DECISION_READINESS_CONTRACT, TRUTH_DECISION_READINESS_INVARIANTS } from '../../contracts/truthDecisionReadiness';

const levels = [
  ['NOT_READY', 'Insufficient evidence or context', 'Do not make a governance decision from this situation.'],
  ['READY_TO_OBSERVE', 'Enough signal to inspect', 'Continue observation and collect authoritative evidence.'],
  ['READY_TO_INVESTIGATE', 'Enough context to investigate', 'Open evidence, lineage and operational investigation surfaces.'],
  ['READY_TO_GOVERN', 'Evidence supports an operator governance decision', 'Still requires authoritative backend authorization before consequential execution.'],
] as const;

export default function TruthDecisionReadinessPage() {
  return <PageContainer>
    <div className="space-y-5 pb-8">
      <header className="rounded-2xl border border-cyan-400/15 bg-cyan-400/[0.025] p-4 sm:p-5">
        <div className="font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-cyan-300">{TRUTH_DECISION_READINESS_CONTRACT}</div>
        <h1 className="mt-2 text-lg font-semibold text-slate-100">Truth → Decision Readiness</h1>
        <p className="mt-1 max-w-3xl text-xs leading-5 text-slate-500">Determines whether assembled evidence is sufficient to inform an operator decision. Readiness never becomes authorization or execution eligibility.</p>
      </header>

      <section className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-white/8 bg-white/[0.02] p-4"><Eye className="h-4 w-4 text-cyan-300" /><div className="mt-3 text-sm font-semibold text-slate-200">Observe</div><p className="mt-1 text-xs leading-5 text-slate-500">Unknown and unproven situations remain visible instead of becoming false healthy states.</p></div>
        <div className="rounded-2xl border border-white/8 bg-white/[0.02] p-4"><Search className="h-4 w-4 text-cyan-300" /><div className="mt-3 text-sm font-semibold text-slate-200">Investigate</div><p className="mt-1 text-xs leading-5 text-slate-500">Sufficient context can route operators toward evidence and causal investigation.</p></div>
        <div className="rounded-2xl border border-white/8 bg-white/[0.02] p-4"><ShieldCheck className="h-4 w-4 text-cyan-300" /><div className="mt-3 text-sm font-semibold text-slate-200">Govern</div><p className="mt-1 text-xs leading-5 text-slate-500">Governance readiness is still not backend authorization and cannot dispatch an action.</p></div>
      </section>

      <section className="rounded-2xl border border-white/8 bg-white/[0.02] p-4 sm:p-5">
        <div className="text-sm font-semibold text-slate-200">Readiness ladder</div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {levels.map(([name, meaning, rule]) => <div key={name} className="rounded-xl border border-white/7 bg-black/10 p-3"><div className="font-mono text-[9px] font-bold tracking-wider text-cyan-300">{name}</div><div className="mt-1 text-xs font-medium text-slate-300">{meaning}</div><p className="mt-1 text-[11px] leading-5 text-slate-500">{rule}</p></div>)}
        </div>
      </section>

      <section className="rounded-2xl border border-amber-400/15 bg-amber-400/[0.025] p-4 sm:p-5">
        <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-amber-300"><XCircle className="h-4 w-4" /> Hard boundary</div>
        <p className="mt-3 text-xs leading-5 text-slate-400">Command Center readiness can explain whether a situation is sufficiently understood for an operator. It cannot grant action eligibility. Backend authorization, governance and the canonical execution path remain authoritative.</p>
      </section>

      <section className="rounded-2xl border border-white/8 bg-white/[0.02] p-4">
        <div className="text-[10px] font-bold uppercase tracking-wider text-cyan-300">Readiness invariants</div>
        <ul className="mt-3 grid gap-x-6 gap-y-2 sm:grid-cols-2">{TRUTH_DECISION_READINESS_INVARIANTS.map((x) => <li key={x} className="text-[11px] leading-5 text-slate-500">• {x}</li>)}</ul>
      </section>
    </div>
  </PageContainer>;
}
