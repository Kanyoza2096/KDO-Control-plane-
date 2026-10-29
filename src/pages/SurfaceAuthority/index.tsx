import { ShieldCheck, Eye, Search, GitBranch } from 'lucide-react';
import { PageContainer } from '../../components/layout/PageContainer';
import { SURFACE_AUTHORITY_CONTRACT, SURFACE_AUTHORITY_INVARIANTS, SURFACE_AUTHORITY_RULES } from '../../contracts/surfaceAuthority';

const icons = { PROJECTION: Eye, GOVERNANCE: ShieldCheck, INVESTIGATION: Search, CERTIFICATION: GitBranch } as const;

export default function SurfaceAuthorityPage() {
  return <PageContainer>
    <div className="space-y-5 pb-8">
      <header className="rounded-2xl border border-cyan-400/15 bg-cyan-400/[0.025] p-4 sm:p-5">
        <div className="font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-cyan-300">{SURFACE_AUTHORITY_CONTRACT}</div>
        <h1 className="mt-2 text-lg font-semibold text-slate-100">Command Center Surface Authority</h1>
        <p className="mt-1 max-w-3xl text-xs leading-5 text-slate-500">Every operator surface declares what it can observe, govern, investigate or certify, and what authoritative evidence is required before it can make a stronger claim.</p>
      </header>

      <section className="rounded-2xl border border-white/8 bg-white/[0.02] p-4 sm:p-5">
        <div className="text-sm font-semibold text-slate-200">Authority rule</div>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-white/7 bg-black/15 p-4"><div className="text-[9px] font-bold uppercase tracking-wider text-slate-600">Command Center</div><div className="mt-2 text-xs leading-5 text-slate-400">Projects state, submits governed intent, investigates evidence and exposes certification status.</div></div>
          <div className="rounded-xl border border-cyan-400/10 bg-cyan-400/[0.025] p-4"><div className="text-[9px] font-bold uppercase tracking-wider text-cyan-300">Authoritative platform</div><div className="mt-2 text-xs leading-5 text-slate-400">Owns identity, authorization, persistence, execution, provider access, verification and reconciliation.</div></div>
          <div className="rounded-xl border border-amber-400/10 bg-amber-400/[0.025] p-4"><div className="text-[9px] font-bold uppercase tracking-wider text-amber-300">No evidence</div><div className="mt-2 text-xs leading-5 text-slate-400">Remains UNKNOWN/UNPROVEN. The UI cannot upgrade absence into success.</div></div>
        </div>
      </section>

      <section className="rounded-2xl border border-white/8 bg-white/[0.02] p-4 sm:p-5">
        <div className="text-sm font-semibold text-slate-200">Surface declarations</div>
        <div className="mt-4 space-y-3">
          {SURFACE_AUTHORITY_RULES.map((surface) => { const Icon = icons[surface.mode]; return <article key={surface.surfaceId} className="rounded-xl border border-white/7 bg-black/15 p-4">
            <div className="flex items-center gap-2"><Icon className="h-4 w-4 text-cyan-300" /><div className="text-sm font-semibold text-slate-200">{surface.surfaceId}</div><span className="ml-auto rounded-full border border-white/8 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-slate-500">{surface.mode}</span></div>
            <p className="mt-2 text-xs leading-5 text-slate-500">{surface.note}</p>
            <div className="mt-3 grid gap-2 text-[10px] text-slate-500 sm:grid-cols-3"><div>Claims: {surface.allowedClaims.join(' · ')}</div><div>Evidence: {surface.requiredEvidence.join(' · ')}</div><div>Mutation: {surface.mayMutate ? 'governed intent only' : 'read-only'}</div></div>
          </article>; })}
        </div>
      </section>

      <section className="rounded-2xl border border-white/8 bg-white/[0.02] p-4 sm:p-5">
        <div className="text-sm font-semibold text-slate-200">Invariants</div>
        <ul className="mt-3 space-y-2 text-xs leading-5 text-slate-500">{SURFACE_AUTHORITY_INVARIANTS.map((rule) => <li key={rule}>• {rule}</li>)}</ul>
      </section>
    </div>
  </PageContainer>;
}
