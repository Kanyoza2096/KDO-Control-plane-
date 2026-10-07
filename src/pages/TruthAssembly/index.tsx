import { AlertTriangle, Database, GitMerge, ShieldCheck } from 'lucide-react';
import { PageContainer } from '../../components/layout/PageContainer';
import { TRUTH_ASSEMBLY_CONTRACT, TRUTH_ASSEMBLY_INVARIANTS, TRUTH_STATE_PRECEDENCE } from '../../contracts/truthAssembly';

const boundaries = [
  ['Authoritative read', 'Current platform state', 'May establish observed truth when evidence is present.'],
  ['Receipt', 'Provider response', 'Evidence of provider response; not final-state proof.'],
  ['Verification', 'Declared truth assertion', 'Valid only within its evidence scope.'],
  ['Reconciliation', 'State agreement/conflict', 'Preserves drift and conflict rather than hiding it.'],
  ['Projection', 'Operator presentation', 'Can organize truth but cannot strengthen it.'],
] as const;

export default function TruthAssemblyPage() {
  return <PageContainer>
    <div className="space-y-5 pb-8">
      <header className="rounded-2xl border border-cyan-400/15 bg-cyan-400/[0.025] p-4 sm:p-5">
        <div className="font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-cyan-300">{TRUTH_ASSEMBLY_CONTRACT}</div>
        <h1 className="mt-2 text-lg font-semibold text-slate-100">Truth Assembly</h1>
        <p className="mt-1 max-w-3xl text-xs leading-5 text-slate-500">Build a conservative operator-facing situation from authoritative evidence without turning the Command Center into the source of truth.</p>
      </header>
      <section className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-white/8 bg-white/[0.02] p-4"><Database className="h-4 w-4 text-cyan-300" /><div className="mt-3 text-sm font-semibold text-slate-200">Source-aware</div><p className="mt-1 text-xs leading-5 text-slate-500">Every assertion retains its source, observation time and evidence references.</p></div>
        <div className="rounded-2xl border border-white/8 bg-white/[0.02] p-4"><GitMerge className="h-4 w-4 text-cyan-300" /><div className="mt-3 text-sm font-semibold text-slate-200">Conflict-preserving</div><p className="mt-1 text-xs leading-5 text-slate-500">Conflicting or stale sources are surfaced instead of averaged into a false healthy state.</p></div>
        <div className="rounded-2xl border border-white/8 bg-white/[0.02] p-4"><ShieldCheck className="h-4 w-4 text-cyan-300" /><div className="mt-3 text-sm font-semibold text-slate-200">Authority-free</div><p className="mt-1 text-xs leading-5 text-slate-500">Assembly can explain truth but cannot authorize, execute or mutate platform state.</p></div>
      </section>
      <section className="rounded-2xl border border-white/8 bg-white/[0.02] p-4 sm:p-5">
        <div className="text-sm font-semibold text-slate-200">Source boundaries</div>
        <div className="mt-4 overflow-x-auto rounded-xl border border-white/7">
          <table className="w-full min-w-[720px] border-collapse text-left text-[11px]"><thead><tr className="border-b border-white/7 text-[9px] uppercase tracking-wider text-slate-600"><th className="p-3">Source</th><th className="p-3">Represents</th><th className="p-3">Assembly rule</th></tr></thead><tbody>{boundaries.map(([name,meaning,rule]) => <tr key={name} className="border-b border-white/5 last:border-0"><td className="p-3 text-slate-300">{name}</td><td className="p-3 text-slate-400">{meaning}</td><td className="p-3 text-slate-500">{rule}</td></tr>)}</tbody></table>
        </div>
      </section>
      <section className="rounded-2xl border border-amber-400/15 bg-amber-400/[0.025] p-4 sm:p-5">
        <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-amber-300"><AlertTriangle className="h-4 w-4" /> Conservative precedence</div>
        <div className="mt-3 flex flex-wrap gap-2">{TRUTH_STATE_PRECEDENCE.map((state) => <span key={state} className="rounded-full border border-white/8 px-2.5 py-1 font-mono text-[9px] text-slate-400">{state}</span>)}</div>
        <p className="mt-3 text-[11px] leading-5 text-slate-500">CONFLICTED, STALE, UNKNOWN and UNPROVEN cannot be hidden by a stronger-looking projection. Generated time is not observation time.</p>
      </section>
      <section className="rounded-2xl border border-white/8 bg-white/[0.02] p-4">
        <div className="text-[10px] font-bold uppercase tracking-wider text-cyan-300">Assembly invariants</div>
        <ul className="mt-3 grid gap-x-6 gap-y-2 sm:grid-cols-2">{TRUTH_ASSEMBLY_INVARIANTS.map((x) => <li key={x} className="text-[11px] leading-5 text-slate-500">• {x}</li>)}</ul>
      </section>
    </div>
  </PageContainer>;
}
