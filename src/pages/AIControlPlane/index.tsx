import { useMemo, useState } from 'react';
import { Bot, BrainCircuit, DollarSign, Gavel, KeyRound, Network, ShieldCheck, Wrench } from 'lucide-react';
import { PageContainer } from '../../components/layout/PageContainer';
import { ResourceShell, type ResourceTab } from '../../components/control-plane/ResourceShell';
import { AI_CONTROL_PLANE_CONTRACT, AI_CONTROL_PLANE_INVARIANTS, emptyAIControlPlaneSnapshot, type AIResourceKind } from '../../contracts/aiControlPlane';

const kinds: Array<{ kind: AIResourceKind; label: string; icon: typeof Bot; description: string }> = [
  { kind: 'agent', label: 'Agents', icon: Bot, description: 'Governed AI identities and bounded responsibilities.' },
  { kind: 'team', label: 'Teams', icon: Network, description: 'Agent coordination and explicit delegation.' },
  { kind: 'model', label: 'Models', icon: BrainCircuit, description: 'Model providers, versions, capability and certification.' },
  { kind: 'tool', label: 'Tools', icon: Wrench, description: 'Tool and MCP-style capability boundaries.' },
  { kind: 'policy', label: 'Policies', icon: ShieldCheck, description: 'Deterministic AI safety and autonomy constraints.' },
  { kind: 'budget', label: 'Budgets', icon: DollarSign, description: 'Consumption boundaries and budget posture.' },
  { kind: 'run', label: 'Runs', icon: Network, description: 'AI activity linked to the canonical Run Model.' },
  { kind: 'decision', label: 'Decisions', icon: Gavel, description: 'Proposals, provenance, disposition and evidence.' },
];

export default function AIControlPlanePage() {
  const [active, setActive] = useState('overview');
  const snapshot = useMemo(() => emptyAIControlPlaneSnapshot(), []);
  const tabs: ResourceTab[] = [{ id: 'overview', label: 'Overview' }, ...kinds.map((k) => ({ id: k.kind, label: k.label }))];
  const selected = kinds.find((k) => k.kind === active);
  return <PageContainer>
    <ResourceShell
      resource={{ kind: 'AI Control Plane', id: AI_CONTROL_PLANE_CONTRACT, name: 'AI Control Plane', description: 'A governed resource plane for agents, teams, models, tools, policies, budgets, runs and decisions. It observes AI; it does not authorize or execute it.', health: 'unknown', certification: 'unknown', contractStatus: 'backend-bound' }}
      tabs={tabs} activeTab={active} onTabChange={setActive}
      actions={<span className="kdo-vx-status text-amber-300"><KeyRound className="h-3.5 w-3.5" /> Projection only</span>}
    >
      {selected ? <ResourceDetail selected={selected} /> : <Overview onSelect={setActive} />}
    </ResourceShell>
  </PageContainer>;
}

function Overview({ onSelect }: { onSelect: (kind: string) => void }) {
  const snapshot = emptyAIControlPlaneSnapshot();
  return <div className="space-y-5">
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {kinds.map(({ kind, label, icon: Icon }) => <button key={kind} type="button" onClick={() => onSelect(kind)} className="min-h-28 rounded-2xl border border-white/8 bg-white/[0.025] p-4 text-left hover:border-cyan-400/20">
        <Icon className="h-4 w-4 text-cyan-300" /><div className="mt-4 text-sm font-semibold text-slate-200">{label}</div><div className="mt-1 text-[11px] text-slate-500">UNKNOWN until authoritative records are exposed.</div>
      </button>)}
    </div>
    <section className="rounded-2xl border border-white/8 bg-white/[0.02] p-4 sm:p-5">
      <div className="flex items-center gap-2 text-sm font-semibold text-slate-200"><ShieldCheck className="h-4 w-4 text-cyan-300" /> Authority boundary</div>
      <div className="mt-4 grid gap-3 sm:grid-cols-4">
        {['AI proposal', 'Policy evaluation', 'Authorization', 'Action Kernel'].map((step, i) => <div key={step} className="rounded-xl border border-white/8 bg-slate-950/30 p-3"><span className="font-mono text-[10px] text-slate-600">0{i + 1}</span><div className="mt-2 text-xs font-semibold text-slate-300">{step}</div></div>)}
      </div>
    </section>
    <div className="rounded-2xl border border-amber-400/15 bg-amber-400/[0.03] p-4 text-xs leading-6 text-slate-400"><strong className="text-amber-300">No AI authority is inferred.</strong> {snapshot.invariants.join(' ')}</div>
  </div>;
}

function ResourceDetail({ selected }: { selected: typeof kinds[number] }) {
  const Icon = selected.icon;
  return <div className="space-y-5">
    <section className="rounded-2xl border border-white/8 bg-white/[0.02] p-5">
      <div className="flex items-start gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl border border-cyan-400/15 bg-cyan-400/5 text-cyan-300"><Icon className="h-5 w-5" /></div><div><h2 className="text-base font-semibold text-slate-100">{selected.label}</h2><p className="mt-1 text-sm text-slate-500">{selected.description}</p></div></div>
      <div className="mt-6 rounded-xl border border-white/8 bg-slate-950/35 p-4"><div className="font-mono text-[10px] uppercase tracking-wider text-slate-600">AUTHORITATIVE READ MODEL</div><div className="mt-2 text-sm text-slate-400">No authoritative {selected.label.toLowerCase()} records are exposed by the current Command Center contract. State remains <b className="text-slate-300">UNKNOWN</b>; KDO does not fabricate inventory.</div></div>
    </section>
    <section className="rounded-2xl border border-white/8 bg-white/[0.02] p-5"><div className="text-[10px] font-bold uppercase tracking-wider text-slate-600">Governance invariant</div><p className="mt-2 text-sm leading-6 text-slate-400">{AI_CONTROL_PLANE_INVARIANTS.find((x) => x.toLowerCase().includes(selected.kind === 'tool' ? 'tool' : selected.kind === 'model' ? 'model' : selected.kind === 'run' ? 'run' : 'agent')) ?? AI_CONTROL_PLANE_INVARIANTS[0]}</p></section>
  </div>;
}
