import { BadgeCheck, GitBranch, ShieldCheck, Waypoints } from 'lucide-react';
import { PageContainer } from '../../components/layout/PageContainer';
import { EVIDENCE_LINEAGE_CONTRACT, EVIDENCE_LINEAGE_INVARIANTS } from '../../contracts/evidenceLineage';

const chain = [
  ['Observation', 'OBSERVED_FROM', 'Authoritative observation'],
  ['Receipt', 'SUPPORTED_BY', 'Provider response evidence'],
  ['Verification', 'VERIFIED_BY', 'Truth assertion within scope'],
  ['Reconciliation', 'RECONCILED_BY', 'Observed-state agreement/conflict'],
  ['Attributed Effect', 'DERIVED_FROM', 'Verified system effect'],
  ['Business Outcome', 'CORRELATED_WITH', 'Independent external measurement'],
] as const;

export default function EvidenceLineagePage() {
  return <PageContainer>
    <div className="space-y-5 pb-8">
      <header className="rounded-2xl border border-cyan-400/15 bg-cyan-400/[0.025] p-4 sm:p-5">
        <div className="font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-cyan-300">{EVIDENCE_LINEAGE_CONTRACT}</div>
        <h1 className="mt-2 text-lg font-semibold text-slate-100">Evidence Lineage</h1>
        <p className="mt-1 max-w-3xl text-xs leading-5 text-slate-500">Trace claims and attributed effects back through observations, receipts, verification and reconciliation without turning correlation into causation.</p>
      </header>
      <section className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-white/8 bg-white/[0.02] p-4"><Waypoints className="h-4 w-4 text-cyan-300" /><div className="mt-3 text-sm font-semibold text-slate-200">Lineage graph</div><p className="mt-1 text-xs leading-5 text-slate-500">Nodes and typed edges preserve how each assertion was formed and what evidence supports it.</p></div>
        <div className="rounded-2xl border border-white/8 bg-white/[0.02] p-4"><ShieldCheck className="h-4 w-4 text-cyan-300" /><div className="mt-3 text-sm font-semibold text-slate-200">Truth boundaries</div><p className="mt-1 text-xs leading-5 text-slate-500">Receipt, verification and reconciliation remain separate proof boundaries.</p></div>
        <div className="rounded-2xl border border-white/8 bg-white/[0.02] p-4"><GitBranch className="h-4 w-4 text-cyan-300" /><div className="mt-3 text-sm font-semibold text-slate-200">Correlation boundary</div><p className="mt-1 text-xs leading-5 text-slate-500">A verified system effect may correlate with a business outcome without proving causation.</p></div>
      </section>
      <section className="rounded-2xl border border-white/8 bg-white/[0.02] p-4 sm:p-5">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-200"><BadgeCheck className="h-4 w-4 text-cyan-300" />Canonical evidence chain</div>
        <div className="mt-4 overflow-x-auto rounded-xl border border-white/7">
          <table className="w-full min-w-[720px] border-collapse text-left text-[11px]"><thead><tr className="border-b border-white/7 text-[9px] uppercase tracking-wider text-slate-600"><th className="p-3">Node</th><th className="p-3">Relationship</th><th className="p-3">Meaning</th></tr></thead><tbody>{chain.map(([node,relation,meaning]) => <tr key={node} className="border-b border-white/5 last:border-0"><td className="p-3 text-slate-300">{node}</td><td className="p-3 font-mono text-cyan-300">{relation}</td><td className="p-3 text-slate-500">{meaning}</td></tr>)}</tbody></table>
        </div>
      </section>
      <section className="rounded-2xl border border-amber-400/15 bg-amber-400/[0.025] p-4">
        <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300">Lineage invariants</div>
        <ul className="mt-3 grid gap-x-6 gap-y-2 sm:grid-cols-2">{EVIDENCE_LINEAGE_INVARIANTS.map((x) => <li key={x} className="text-[11px] leading-5 text-slate-500">• {x}</li>)}</ul>
      </section>
    </div>
  </PageContainer>;
}
