import { Layers3, ServerCog, MonitorCog, ShieldCheck, ArrowDown, CircleAlert } from 'lucide-react';
import { PageContainer } from '../../components/layout/PageContainer';
import { PLATFORM_BOUNDARY_CONTRACT, PLATFORM_BOUNDARY_INVARIANTS, emptyPlatformBoundarySnapshot } from '../../contracts/platformBoundary';

function SurfaceCard({ title, icon: Icon, children }: { title: string; icon: typeof Layers3; children: React.ReactNode }) {
  return <section className="rounded-2xl border border-white/8 bg-white/[0.02] p-4 sm:p-5">
    <div className="flex items-center gap-2 text-sm font-semibold text-slate-200"><Icon className="h-4 w-4 text-cyan-300" />{title}</div>
    <div className="mt-4">{children}</div>
  </section>;
}

export default function PlatformBoundaryPage() {
  const snapshot = emptyPlatformBoundarySnapshot();
  return <PageContainer>
    <div className="space-y-5 pb-8">
      <header className="rounded-2xl border border-cyan-400/15 bg-cyan-400/[0.025] p-4 sm:p-5">
        <div className="font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-cyan-300">{PLATFORM_BOUNDARY_CONTRACT}</div>
        <h1 className="mt-2 text-lg font-semibold text-slate-100">KDO Platform / Command Center Boundary</h1>
        <p className="mt-1 max-w-3xl text-xs leading-5 text-slate-500">A phase-ownership projection that makes clear which capabilities belong to the underlying KDO platform and which responsibilities belong to the Command Center operator surface.</p>
      </header>

      <SurfaceCard title="Two-track architecture" icon={Layers3}>
        <div className="grid gap-3 md:grid-cols-[1fr_auto_1fr] md:items-stretch">
          <div className="rounded-xl border border-cyan-400/10 bg-cyan-400/[0.025] p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-cyan-200"><ServerCog className="h-4 w-4" />KDO Platform</div>
            <ul className="mt-3 space-y-2 text-xs leading-5 text-slate-400">
              <li>• Authoritative identity, sessions and tenancy</li><li>• Governance and authorization enforcement</li><li>• Action Kernel and durable execution</li><li>• Connector/provider access</li><li>• AI runtime, Runs and workers</li><li>• Verification, reconciliation and persistence</li><li>• Reliability and operational telemetry</li>
            </ul>
          </div>
          <div className="hidden place-items-center md:grid"><ArrowDown className="h-5 w-5 rotate-[-90deg] text-slate-600" /></div>
          <div className="rounded-xl border border-white/8 bg-black/15 p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-200"><MonitorCog className="h-4 w-4 text-cyan-300" />Command Center</div>
            <ul className="mt-3 space-y-2 text-xs leading-5 text-slate-400">
              <li>• Project authoritative read models</li><li>• Operator controls and governed intent</li><li>• Investigation and evidence navigation</li><li>• Governance and certification cockpit</li><li>• AI/resource/workflow projections</li><li>• Reliability and incident operations</li><li>• Mobile-first operator experience</li>
            </ul>
          </div>
        </div>
        <div className="mt-3 rounded-xl border border-amber-400/15 bg-amber-400/[0.025] p-3 text-xs leading-5 text-slate-400"><b className="text-amber-300">Boundary:</b> Command Center can describe, project and control through authoritative interfaces; it does not become a second execution engine, ledger, authorization authority or provider gateway.</div>
      </SurfaceCard>

      <SurfaceCard title="Phase ownership" icon={Layers3}>
        <div className="overflow-x-auto rounded-xl border border-white/7">
          <table className="w-full min-w-[760px] border-collapse text-left text-[11px]">
            <thead><tr className="border-b border-white/7 bg-white/[0.02] text-[9px] uppercase tracking-wider text-slate-600"><th className="p-3">Phase</th><th className="p-3">Primary owner</th><th className="p-3">Command Center role</th><th className="p-3">Backend required</th><th className="p-3">Boundary note</th></tr></thead>
            <tbody>{snapshot.phaseOwnership.map((p) => <tr key={p.phase} className="border-b border-white/5 last:border-0"><td className="p-3 font-mono text-cyan-300">P{p.phase} · {p.name}</td><td className="p-3 text-slate-300">{p.primaryOwner}</td><td className="p-3 text-slate-400">{p.commandCenterRole}</td><td className="p-3 text-slate-400">{p.backendRequired ? 'YES' : 'NO'}</td><td className="p-3 text-slate-500">{p.note}</td></tr>)}</tbody>
          </table>
        </div>
      </SurfaceCard>

      <SurfaceCard title="Certification boundary" icon={ShieldCheck}>
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-white/7 bg-black/15 p-4"><div className="text-[9px] font-bold uppercase tracking-wider text-slate-600">Frontend evidence</div><div className="mt-2 text-xs leading-5 text-slate-400">Can certify projection contracts, navigation, operator behavior and boundary invariants.</div></div>
          <div className="rounded-xl border border-amber-400/10 bg-amber-400/[0.025] p-4"><div className="text-[9px] font-bold uppercase tracking-wider text-amber-300">Backend evidence</div><div className="mt-2 text-xs leading-5 text-slate-400">Required to prove actual persistence, authorization, execution, provider dispatch, verification and reconciliation.</div></div>
          <div className="rounded-xl border border-white/7 bg-black/15 p-4"><div className="text-[9px] font-bold uppercase tracking-wider text-slate-600">Missing evidence</div><div className="mt-2 text-xs leading-5 text-slate-400">Remains UNKNOWN/UNPROVEN. Command Center does not convert absence into success.</div></div>
        </div>
      </SurfaceCard>

      <section className="rounded-2xl border border-amber-400/15 bg-amber-400/[0.025] p-4">
        <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-amber-300"><CircleAlert className="h-3.5 w-3.5" />Boundary invariants</div>
        <ul className="mt-3 grid gap-x-6 gap-y-2 sm:grid-cols-2">{PLATFORM_BOUNDARY_INVARIANTS.map((x) => <li key={x} className="text-[11px] leading-5 text-slate-500">• {x}</li>)}</ul>
      </section>
    </div>
  </PageContainer>;
}
