import { useMemo, useState } from 'react';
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
  const [activeTab, setActiveTab] = useState('overview');
  const [selectedDisposition, setSelectedDisposition] = useState<ToolInvocationDisposition>('AUTHORIZATION_REQUIRED');
  const [filter, setFilter] = useState('');
  const visibleDispositions = dispositions.filter((item) => `${item.value} ${item.label} ${item.description}`.toLowerCase().includes(filter.trim().toLowerCase()));
  const selected = dispositions.find((item) => item.value === selectedDisposition) ?? dispositions[0];
  return <PageContainer>
    <ResourceShell
      resource={{ kind: 'Tool Governance', id: TOOL_GOVERNANCE_CONTRACT, name: 'Tool Governance', description: 'Governed registration and invocation evidence for tools and MCP-style capabilities. The authoritative tool inventory endpoint is not wired to this page yet; this surface is reference-only until that contract is connected.', health: 'unknown', certification: 'unknown', contractStatus: 'unbound' }}
      tabs={[{ id: 'overview', label: 'Overview' }, { id: 'invocation', label: 'Invocation lifecycle' }, { id: 'invariants', label: 'Safety invariants' }]}
      activeTab={activeTab} onTabChange={setActiveTab}
      actions={<span className="kdo-vx-status text-amber-300"><KeyRound className="h-3.5 w-3.5" /> Projection only</span>}
    >
      <div className="space-y-5">
        {activeTab === 'overview' && <>
          <section className="rounded-2xl border border-amber-400/20 bg-amber-400/[.035] p-4 text-xs leading-6 text-amber-100"><strong>Live contract status: UNBOUND.</strong> No authoritative tool inventory or invocation-evidence payload is loaded on this page. The lifecycle and invariants below are contract reference material, not live tool records or authorization decisions.</section>
          <section className="grid gap-3 sm:grid-cols-3">
            <StatusCard icon={Wrench} title="Registered tools" value="UNKNOWN" detail="No authoritative tool inventory is exposed by this Command Center contract." />
            <StatusCard icon={ShieldCheck} title="Trust posture" value="UNKNOWN" detail="Trust must come from authoritative certification/policy evidence." />
            <StatusCard icon={Network} title="Transport" value="MCP ≠ authority" detail="Transport only carries an invocation; it cannot grant permission." />
          </section>
          <section className="rounded-2xl border border-white/8 bg-white/[0.02] p-4 sm:p-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-200"><ShieldCheck className="h-4 w-4 text-cyan-300" /> Canonical governed tool path</div>
            <div className="mt-4 grid gap-2 sm:grid-cols-3 lg:grid-cols-6">{['AI proposal', 'Tool policy', 'Authorization', 'KCPG', 'Action Kernel', 'Receipt → verify → reconcile'].map((step, i) => <div key={step} className="rounded-xl border border-white/8 bg-slate-950/35 p-3"><span className="font-mono text-[10px] text-slate-600">0{i + 1}</span><div className="mt-2 text-xs font-semibold text-slate-300">{step}</div></div>)}</div>
          </section>
          <section className="rounded-2xl border border-white/8 bg-amber-400/[0.03] p-4 text-xs leading-6 text-slate-400"><strong className="text-amber-300">No tool inventory is fabricated.</strong> Current truth is {snapshot.truth}. {TOOL_GOVERNANCE_INVARIANTS.slice(0, 2).join(' ')}</section>
        </>}
        {activeTab === 'invocation' && <section className="rounded-2xl border border-white/8 bg-white/[0.02] p-4 sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="text-sm font-semibold text-slate-200">Invocation lifecycle explorer</h2><p className="mt-1 text-xs text-slate-500">Select a disposition to inspect its meaning and required boundary.</p></div><input value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Filter invocation dispositions" placeholder="Filter lifecycle states…" className="rounded-lg border border-white/10 bg-slate-950/50 px-3 py-2 text-xs text-slate-200 outline-none focus:border-cyan-400/40" /></div>
          <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{visibleDispositions.map((item) => <button key={item.value} type="button" aria-pressed={selectedDisposition === item.value} onClick={() => setSelectedDisposition(item.value)} className={`rounded-xl border p-3 text-left transition-colors ${selectedDisposition === item.value ? 'border-cyan-400/50 bg-cyan-400/[0.08]' : 'border-white/8 bg-slate-950/30 hover:border-white/20'}`}><div className="flex items-center gap-2 text-xs font-semibold text-slate-200">{item.value === 'AUTHORIZED' ? <CheckCircle2 className="h-3.5 w-3.5" /> : item.value === 'DENIED' || item.value === 'REVOKED' ? <XCircle className="h-3.5 w-3.5" /> : <Ban className="h-3.5 w-3.5" />}{item.label}</div><p className="mt-2 text-[11px] leading-5 text-slate-500">{item.description}</p></button>)}</div>
          {visibleDispositions.length === 0 && <p className="mt-4 rounded-lg border border-white/10 p-4 text-xs text-slate-500">No lifecycle states match this filter.</p>}
          <div className="mt-4 rounded-xl border border-cyan-400/20 bg-cyan-400/[0.04] p-4"><div className="text-[10px] uppercase tracking-widest text-cyan-300">Selected disposition</div><div className="mt-1 text-sm font-semibold text-slate-100">{selected.label} <span className="font-mono text-xs text-slate-500">({selected.value})</span></div><p className="mt-2 text-xs leading-5 text-slate-400">{selected.description}</p><p className="mt-2 text-[11px] text-slate-500">This is a lifecycle reference, not a live authorization result. Only backend evidence can establish the actual disposition of an invocation.</p></div>
        </section>}
        {activeTab === 'invariants' && <section className="rounded-2xl border border-white/8 bg-white/[0.02] p-4 sm:p-5"><h2 className="text-sm font-semibold text-slate-200">Safety invariants</h2><p className="mt-1 text-xs text-slate-500">Use this checklist when reviewing a tool integration or invocation path.</p><div className="mt-4 space-y-2">{TOOL_GOVERNANCE_INVARIANTS.map((invariant, i) => <div key={`${i}-${invariant}`} className="flex gap-3 rounded-lg border border-white/8 bg-slate-950/30 p-3"><span className="font-mono text-[10px] text-cyan-300">{String(i + 1).padStart(2, '0')}</span><p className="text-xs leading-5 text-slate-400">{invariant}</p></div>)}</div><div className="mt-4 rounded-lg border border-amber-400/15 bg-amber-400/[0.03] p-3 text-xs text-amber-200/80">No action on this page grants tool execution authority or changes policy.</div></section>}
      </div>
    </ResourceShell>
  </PageContainer>;
}

function StatusCard({ icon: Icon, title, value, detail }: { icon: typeof Wrench; title: string; value: string; detail: string }) {
  return <div className="rounded-2xl border border-white/8 bg-white/[0.02] p-4"><Icon className="h-4 w-4 text-cyan-300" /><div className="mt-3 text-[10px] uppercase tracking-wider text-slate-600">{title}</div><div className="mt-1 text-sm font-semibold text-slate-200">{value}</div><p className="mt-1 text-[11px] leading-5 text-slate-500">{detail}</p></div>;
}
