import { Activity, ArrowRight, CircleAlert, Layers3, ShieldCheck } from 'lucide-react';
import type { ReactNode } from 'react';
import { PageContainer } from '../../components/layout/PageContainer';
import { useStore } from '../../store/useStore';
import { CONTROL_PLANE_CHAIN, createControlPlaneContext, type ControlPlaneSurface } from '../../contracts/controlPlaneConvergence';

const SURFACES: Array<{ id: ControlPlaneSurface; label: string; description: string }> = [
  { id: 'mission', label: 'Mission', description: 'System posture, active work and operator attention.' },
  { id: 'governance', label: 'Governance', description: 'Decision context, handoff and outcome projections.' },
  { id: 'investigation', label: 'Investigation', description: 'Evidence, lineage, incidents and causal analysis.' },
  { id: 'workforce', label: 'Workforce', description: 'Worker/run projections without browser-owned execution.' },
  { id: 'knowledge', label: 'Knowledge', description: 'Evidence-aware knowledge and provenance.' },
  { id: 'certification', label: 'Certification', description: 'Release and capability certification evidence.' },
  { id: 'operations', label: 'Operations', description: 'Reliability, connectors and reconciliation.' },
];

export function ControlPlaneConvergencePage() {
  const workspaceId = useStore((s) => s.workspaceId);
  const role = useStore((s) => s.credentialRole);
  const live = useStore((s) => s.isUsingLiveBackendData);
  const context = createControlPlaneContext({ workspaceId: workspaceId ?? undefined, currentSurface: 'mission', truth: live ? 'LIVE' : 'UNKNOWN' });

  return <PageContainer><div className="space-y-5">
    <header className="rounded-[2rem] border border-cyan-300/15 bg-cyan-300/[.025] p-5 sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div><div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[.2em] text-cyan-300"><Layers3 className="h-4 w-4"/> P70 / CONTROL PLANE CONVERGENCE</div><h1 className="mt-2 text-2xl font-semibold text-white sm:text-3xl">One operator control plane</h1><p className="mt-2 max-w-3xl text-sm leading-6 text-slate-400">Every major Command Center surface now uses the same principal, session, workspace, truth, evidence and governance vocabulary. This page is a projection of that contract—not a second authority.</p></div>
        <div className="rounded-xl border border-white/10 bg-black/20 px-3 py-2 text-[10px] font-mono text-slate-500">{context.schema}<br/><span className="text-slate-300">AUTHORITY: NONE</span></div>
      </div>
    </header>
    <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{SURFACES.map((surface) => <article key={surface.id} className="rounded-2xl border border-white/[.08] bg-white/[.02] p-4"><div className="flex items-center justify-between gap-3"><strong className="text-sm text-white">{surface.label}</strong><span className="rounded-full border border-white/10 px-2 py-0.5 text-[8px] font-mono uppercase tracking-wider text-slate-500">Declared</span></div><p className="mt-2 text-xs leading-5 text-slate-500">{surface.description}</p><div className="mt-3 text-[9px] font-mono uppercase tracking-[.14em] text-slate-600">Shared context · {workspaceId ?? 'workspace unknown'}</div></article>)}</section>
    <section className="rounded-2xl border border-white/[.08] bg-white/[.02] p-4 sm:p-5"><div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[.18em] text-cyan-300"><Activity className="h-4 w-4"/> Canonical control path</div><div className="mt-4 flex flex-wrap items-center gap-2">{CONTROL_PLANE_CHAIN.map((item, index) => <span key={item} className="flex items-center gap-2"><span className="rounded-lg border border-white/[.07] bg-black/20 px-2.5 py-2 text-[9px] font-mono text-slate-400">{item}</span>{index < CONTROL_PLANE_CHAIN.length - 1 && <ArrowRight className="h-3 w-3 text-slate-700"/>}</span>)}</div></section>
    <section className="grid gap-3 md:grid-cols-3"><Metric icon={<ShieldCheck/>} label="SESSION / ROLE" value={role ?? 'UNKNOWN'}/><Metric icon={<Activity/>} label="TRUTH FEED" value={live ? 'LIVE' : 'UNKNOWN'}/><Metric icon={<CircleAlert/>} label="EXECUTION AUTHORITY" value="NONE IN COMMAND CENTER"/></section>
  </div></PageContainer>;
}
function Metric({ icon, label, value }: { icon: ReactNode; label: string; value: string }) { return <div className="rounded-2xl border border-white/[.08] bg-white/[.02] p-4"><div className="flex items-center gap-2 text-[9px] font-mono tracking-[.16em] text-slate-600">{icon}{label}</div><div className="mt-2 text-sm font-semibold text-slate-200 break-words">{value}</div></div>; }
