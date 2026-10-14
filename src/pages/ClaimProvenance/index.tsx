import { BadgeCheck, FileSearch, GitBranch, ShieldCheck } from 'lucide-react';
import { PageContainer } from '../../components/layout/PageContainer';
import { CLAIM_PROVENANCE_CONTRACT, CLAIM_PROVENANCE_INVARIANTS } from '../../contracts/claimProvenance';

const examples = [
  ['Execution completed', 'VERIFIED', 'AUTHORITATIVE_BACKEND', 'DIRECT'],
  ['Provider receipt observed', 'OBSERVED', 'AUTHORITATIVE_BACKEND', 'DIRECT'],
  ['Business outcome correlated', 'UNPROVEN', 'EXTERNAL_PROVIDER', 'CORRELATED'],
  ['Frontend loading state', 'DESCRIPTIVE', 'FRONTEND_DERIVED', 'DERIVED'],
] as const;

export default function ClaimProvenancePage() {
  return <PageContainer>
    <div className="space-y-5 pb-8">
      <header className="rounded-2xl border border-cyan-400/15 bg-cyan-400/[0.025] p-4 sm:p-5">
        <div className="font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-cyan-300">{CLAIM_PROVENANCE_CONTRACT}</div>
        <h1 className="mt-2 text-lg font-semibold text-slate-100">Claim Provenance</h1>
        <p className="mt-1 max-w-3xl text-xs leading-5 text-slate-500">Every operational claim carries an explicit evidence posture. Provenance explains why a surface may display a claim without turning the Command Center into an authority.</p>
      </header>

      <section className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-white/8 bg-white/[0.02] p-4"><FileSearch className="h-4 w-4 text-cyan-300" /><div className="mt-3 text-sm font-semibold text-slate-200">Source</div><p className="mt-1 text-xs leading-5 text-slate-500">Where the evidence originated: authoritative backend, provider, frontend-derived state, or missing.</p></div>
        <div className="rounded-2xl border border-white/8 bg-white/[0.02] p-4"><GitBranch className="h-4 w-4 text-cyan-300" /><div className="mt-3 text-sm font-semibold text-slate-200">Derivation</div><p className="mt-1 text-xs leading-5 text-slate-500">Direct, derived, correlated or certification-scoped. Correlation never becomes causation by implication.</p></div>
        <div className="rounded-2xl border border-white/8 bg-white/[0.02] p-4"><ShieldCheck className="h-4 w-4 text-cyan-300" /><div className="mt-3 text-sm font-semibold text-slate-200">Authority</div><p className="mt-1 text-xs leading-5 text-slate-500">Verified and certified claims require authoritative evidence references; missing evidence remains unproven.</p></div>
      </section>

      <section className="rounded-2xl border border-white/8 bg-white/[0.02] p-4 sm:p-5">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-200"><BadgeCheck className="h-4 w-4 text-cyan-300" />Claim examples</div>
        <div className="mt-4 overflow-x-auto rounded-xl border border-white/7">
          <table className="w-full min-w-[680px] border-collapse text-left text-[11px]"><thead><tr className="border-b border-white/7 text-[9px] uppercase tracking-wider text-slate-600"><th className="p-3">Claim</th><th className="p-3">State</th><th className="p-3">Authority</th><th className="p-3">Provenance</th></tr></thead><tbody>{examples.map(([claim,state,authority,kind]) => <tr key={claim} className="border-b border-white/5 last:border-0"><td className="p-3 text-slate-300">{claim}</td><td className="p-3 font-mono text-cyan-300">{state}</td><td className="p-3 text-slate-400">{authority}</td><td className="p-3 text-slate-500">{kind}</td></tr>)}</tbody></table>
        </div>
      </section>

      <section className="rounded-2xl border border-amber-400/15 bg-amber-400/[0.025] p-4">
        <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300">Provenance invariants</div>
        <ul className="mt-3 grid gap-x-6 gap-y-2 sm:grid-cols-2">{CLAIM_PROVENANCE_INVARIANTS.map((x) => <li key={x} className="text-[11px] leading-5 text-slate-500">• {x}</li>)}</ul>
      </section>
    </div>
  </PageContainer>;
}
