import { useMemo } from 'react';
import { Ban, CheckCircle2, KeyRound, Network, ShieldCheck, Wrench, XCircle } from 'lucide-react';
import { PageContainer } from '../../components/layout/PageContainer';
import { ResourceShell } from '../../components/control-plane/ResourceShell';
import { emptyToolGovernanceSnapshot, TOOL_GOVERNANCE_CONTRACT, TOOL_GOVERNANCE_INVARIANTS, type ToolInvocationDisposition } from '../../contracts/toolGovernance';

const dispositions: Array<{ value: ToolInvocationDisposition; label: string; description: string }> = [
  { value: 'PROPOSED', label: 'Proposed', description: 'AI has proposed a tool call; no authority is implied.' },
  { value: 'POLICY_ALLOWED', label: 'Policy allowed', description: 'Deterministic AI policy permits consideration; authorization is still separate.' },
  { value: 'AUTHORIZATION_REQUIRED', label: 'Authorization required', description: 'The operation must enter the authoritative authorization boundary.' },
  { value: 'AUTHORIZED', label: 'Authorized', description: 'Authoritative authorization has permitted the governed operation.' },
  { value: 'DENIED', label: 'Denied', description: 'The authoritative authorization boundary rejected the operation.' },
  { value: 'REVOKED', label: 'Revoked', description: 'Tool access or certification has been revoked; fail closed.' },
  { value: 'UNPROVEN', label: 'Unproven', description: 'Invocation evidence is incomplete and must not be treated as successful final state.' },
];

export default function ToolGovernancePage() {
  const snapshot = useMemo(() => emptyToolGovernanceSnapshot(), []);
  return <PageContainer>
    <ResourceShell
      resource={{ kind: 'Tool Governance', id: TOOL_GOVERNANCE_CONTRACT, name: 'Tool Governance', description: 'Governed registration and invocation evidence for tools and MCP-style capabilities. Registration never becomes execution authority.', health: 'unknown', certification: 'unknown', contractStatus: 'backend-bound' }}
      tabs={[{ id: 'overview', label: 'Overview' }, { id: 'invocation', label: 'Invocation lifecycle' }, { id: 'invariants', label: 'Safety invariants' }]}
      activeTab="overview" onTabChange={() => undefined}
      actions={<span className="kdo-vx-status text-amber-300"><KeyRound className="h-3.5 w-3.5" /> Projection only</span>}
    >
      <div className="space-y-5">
        <section className="grid gap-3 sm:grid-cols-3">
          <StatusCard icon={Wrench} title="Registered tools" value="UNKNOWN" detail="No authoritative tool inventory is exposed by this Command Center contract." />
          <StatusCard icon={ShieldCheck} title="Trust posture" value="UNKNOWN" detail="Trust must come from authoritative certification/policy evidence." />
          <StatusCard icon={Network} title="Transport" value="MCP ≠ authority" detail="Transport only carries an invocation; it cannot grant permission." />
        </section>
        <section className="rounded-2xl border border-white/8 bg-white/[0.02] p-4 sm:p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-200"><ShieldCheck className="h-4 w-4 text-cyan-300" /> Canonical governed tool path</div>
          <div className="mt-4 grid gap-2 sm:grid-cols-6">
            {['AI proposal', 'Tool policy', 'Authorization', 'KCPG', 'Action Kernel', 'Receipt → verify → reconcile'].map((step, i) => <div key={step} className="rounded-xl border border-white/8 bg-slate-950/35 p-3"><span className="font-mono text-[10px] text-slate-600">0{i + 1}</span><div className="mt-2 text-xs font-semibold text-slate-300">{step}</div></div>)}
          </div>
        </section>
        <section className="rounded-2xl border border-white/8 bg-white/[0.02] p-4 sm:p-5">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-600">Invocation disposition</div>
          <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {dispositions.map((item) => <div key={item.value} className="rounded-xl border border-white/8 bg-slate-950/30 p-3"><div className="flex items-center gap-2 text-xs font-semibold text-slate-300">{item.value === 'AUTHORIZED' ? <CheckCircle2 className="h-3.5 w-3.5" /> : item.value === 'DENIED' || item.value === 'REVOKED' ? <XCircle className="h-3.5 w-3.5" /> : <Ban className="h-3.5 w-3.5" />}{item.label}</div><p className="mt-2 text-[11px] leading-5 text-slate-500">{item.description}</p></div>)}
          </div>
        </section>
        <section className="rounded-2xl border border-amber-400/15 bg-amber-400/[0.03] p-4 text-xs leading-6 text-slate-400"><strong className="text-amber-300">No tool inventory is fabricated.</strong> Current truth is {snapshot.truth}. {TOOL_GOVERNANCE_INVARIANTS.slice(0, 4).join(' ')}</section>
      </div>
    </ResourceShell>
  </PageContainer>;
}

function StatusCard({ icon: Icon, title, value, detail }: { icon: typeof Wrench; title: string; value: string; detail: string }) {
  return <div className="rounded-2xl border border-white/8 bg-white/[0.02] p-4"><Icon className="h-4 w-4 text-cyan-300" /><div className="mt-3 text-[10px] uppercase tracking-wider text-slate-600">{title}</div><div className="mt-1 text-sm font-semibold text-slate-200">{value}</div><p className="mt-1 text-[11px] leading-5 text-slate-500">{detail}</p></div>;
}
