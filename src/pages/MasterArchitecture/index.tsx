import { ShieldCheck, GitBranch, Fingerprint, Activity, BrainCircuit, LockKeyhole } from 'lucide-react';
import { PageContainer } from '../../components/layout/PageContainer';
import { MASTER_ARCHITECTURE_CONTRACT, MASTER_ARCHITECTURE_INVARIANTS, DEFAULT_LEARNING_GATES, emptyMasterArchitectureSnapshot, type ConnectorClass } from '../../contracts/masterArchitecture';

const connectorClasses: ConnectorClass[] = ['SYNC', 'ASYNC_JOB', 'CALLBACK_EVENT', 'TRANSACTIONAL', 'BATCH', 'STREAMING', 'HUMAN_MEDIATED'];

function Section({ title, icon: Icon, children }: { title: string; icon: typeof ShieldCheck; children: React.ReactNode }) {
  return <section className="rounded-2xl border border-white/8 bg-white/[0.02] p-4 sm:p-5">
    <div className="flex items-center gap-2 text-sm font-semibold text-slate-200"><Icon className="h-4 w-4 text-cyan-300" />{title}</div>
    <div className="mt-4">{children}</div>
  </section>;
}

function Flow({ items }: { items: string[] }) {
  return <div className="flex flex-wrap items-center gap-2">
    {items.map((item, index) => <span key={item} className="contents"><span className="rounded-lg border border-white/8 bg-slate-950/35 px-3 py-2 text-xs font-medium text-slate-300">{item}</span>{index < items.length - 1 && <span className="text-slate-700">→</span>}</span>)}
  </div>;
}

export default function MasterArchitecturePage() {
  const snapshot = emptyMasterArchitectureSnapshot();
  return <PageContainer>
    <div className="space-y-5 pb-8">
      <header className="rounded-2xl border border-cyan-400/15 bg-cyan-400/[0.025] p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-cyan-300">{MASTER_ARCHITECTURE_CONTRACT}</div>
            <h1 className="mt-2 text-lg font-semibold text-slate-100">Canonical Master Architecture</h1>
            <p className="mt-1 max-w-3xl text-xs leading-5 text-slate-500">The Command Center projection of KDO's canonical context, intelligence, governance, execution, evidence and learning boundaries.</p>
          </div>
          <div className="rounded-xl border border-white/8 bg-black/20 px-3 py-2 text-[10px] text-slate-500"><b className="text-amber-300">Projection only</b><br />Execution authority: Action Kernel</div>
        </div>
      </header>

      <Section title="Request topology" icon={GitBranch}>
        <Flow items={['Channel', 'Principal Resolution', 'Session Context', 'Intent', 'Intelligence', 'Run', 'ActionIntent', 'Governance', 'KCPG', 'Action Kernel']} />
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-white/8 bg-black/15 p-3"><div className="text-[10px] font-bold uppercase tracking-wider text-slate-600">Principal failure</div><div className="mt-2 text-xs text-slate-400">Unresolved actor → terminate with 401-class disposition + audit event.</div></div>
          <div className="rounded-xl border border-white/8 bg-black/15 p-3"><div className="text-[10px] font-bold uppercase tracking-wider text-slate-600">Intent semantics</div><div className="mt-2 text-xs text-slate-400">Intent identifies what the actor wants. Intelligence decides how to accomplish it.</div></div>
          <div className="rounded-xl border border-white/8 bg-black/15 p-3"><div className="text-[10px] font-bold uppercase tracking-wider text-slate-600">Shared context</div><div className="mt-2 text-xs text-slate-400">Principal, workspace, scopes, budget and session integrity are contextual inputs across planes.</div></div>
        </div>
      </Section>

      <Section title="Intelligence and workflow containment" icon={BrainCircuit}>
        <div className="rounded-xl border border-white/8 bg-slate-950/25 p-4">
          <div className="grid gap-2 sm:grid-cols-7">
            {['Agents', 'Teams', 'Models', 'Workers', 'Skills', 'Planner', 'Decision Engine'].map(x => <div key={x} className="rounded-lg border border-white/6 bg-white/[0.02] px-3 py-2 text-center text-[11px] text-slate-400">{x}</div>)}
          </div>
          <div className="mt-3 rounded-xl border border-cyan-400/10 bg-cyan-400/[0.025] p-3">
            <div className="font-mono text-[9px] uppercase tracking-wider text-cyan-300">RUN — durable intelligence unit</div>
            <div className="mt-2 grid gap-2 sm:grid-cols-5">{['Plan', 'Tasks', 'Decisions', 'ActionIntents', 'Budget'].map(x => <div key={x} className="rounded-lg border border-white/6 px-3 py-2 text-[11px] text-slate-400">{x}</div>)}</div>
            <div className="mt-3 text-[10px] leading-5 text-slate-500">Workflow is a container. Nodes may be tasks, decisions, tool calls, direct actions or bounded sub-workflows.</div>
          </div>
        </div>
      </Section>

      <Section title="Kernel → Connector responsibility boundary" icon={LockKeyhole}>
        <div className="grid gap-3 md:grid-cols-2">
          <div className="rounded-xl border border-cyan-400/10 bg-cyan-400/[0.025] p-4"><div className="font-mono text-[9px] uppercase tracking-wider text-cyan-300">ACTION KERNEL OWNS</div><ul className="mt-3 space-y-2 text-xs text-slate-400">{snapshot.connectorBoundary.kernelOwns.map(x => <li key={x}>• {x.replaceAll('_', ' ')}</li>)}</ul></div>
          <div className="rounded-xl border border-white/8 bg-black/15 p-4"><div className="font-mono text-[9px] uppercase tracking-wider text-slate-600">CONNECTOR OWNS</div><ul className="mt-3 space-y-2 text-xs text-slate-400">{snapshot.connectorBoundary.connectorOwns.map(x => <li key={x}>• {x.replaceAll('_', ' ')}</li>)}</ul></div>
        </div>
        <div className="mt-3 rounded-xl border border-amber-400/15 bg-amber-400/[0.025] p-3 text-xs leading-5 text-slate-400"><b className="text-amber-300">Single logical-retry owner:</b> Action Kernel. Connector transport retries are separately constrained. Idempotency identity originates from ActionIntent and is mapped, not regenerated, downstream.</div>
        <div className="mt-3 flex flex-wrap gap-2">{connectorClasses.map(x => <span key={x} className="rounded-md border border-white/7 bg-white/[0.02] px-2 py-1 font-mono text-[9px] text-slate-500">{x}</span>)}</div>
      </Section>

      <Section title="Evidence and effect boundary" icon={Fingerprint}>
        <Flow items={['Receipt', 'Verification', 'Reconciliation', 'Attributed Effect']} />
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-white/8 bg-black/15 p-3 text-xs text-slate-400"><b className="text-slate-200">Receipt</b><br />Evidence that a provider interaction occurred.</div>
          <div className="rounded-xl border border-white/8 bg-black/15 p-3 text-xs text-slate-400"><b className="text-slate-200">Verification</b><br />Evidence that the intended state/effect is actually observed.</div>
          <div className="rounded-xl border border-cyan-400/10 bg-cyan-400/[0.025] p-3 text-xs text-slate-400"><b className="text-cyan-300">Attributed Effect</b><br />Stable effect identity joining Run + Transaction + evidence; not a claim of business causation.</div>
        </div>
      </Section>

      <Section title="Security controls by boundary" icon={ShieldCheck}>
        <div className="grid gap-2 sm:grid-cols-3">{Object.entries(snapshot.security).map(([key, value]) => <div key={key} className="rounded-lg border border-white/7 bg-black/15 p-3"><div className="font-mono text-[9px] uppercase tracking-wider text-slate-600">{key.replaceAll(/([A-Z])/g, ' $1')}</div><div className="mt-2 text-[11px] leading-5 text-slate-400">{value}</div></div>)}</div>
      </Section>

      <Section title="Continuous measurement and governed learning" icon={Activity}>
        <div className="grid gap-3 md:grid-cols-2">
          <div className="rounded-xl border border-white/8 bg-black/15 p-4"><div className="text-xs font-semibold text-slate-200">Operational Intelligence</div><div className="mt-2 text-xs leading-5 text-slate-500">Events, traces, metrics, incidents and reliability signals are emitted continuously by every plane.</div></div>
          <div className="rounded-xl border border-white/8 bg-black/15 p-4"><div className="text-xs font-semibold text-slate-200">Business Outcomes</div><div className="mt-2 text-xs leading-5 text-slate-500">Observed independently and correlated with Attributed Effects; correlation is not assumed causation.</div></div>
        </div>
        <div className="mt-3 grid gap-2 sm:grid-cols-5">{DEFAULT_LEARNING_GATES.map(g => <div key={g.target} className="rounded-xl border border-white/7 bg-white/[0.02] p-3"><div className="font-mono text-[9px] font-bold text-cyan-300">{g.target}</div><div className="mt-2 text-[10px] font-semibold text-slate-300">{g.owner}</div><div className="mt-1 text-[10px] leading-4 text-slate-500">{g.gate}</div></div>)}</div>
      </Section>

      <section className="rounded-2xl border border-amber-400/15 bg-amber-400/[0.025] p-4">
        <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300">Architecture invariants</div>
        <ul className="mt-3 grid gap-x-6 gap-y-2 sm:grid-cols-2">{MASTER_ARCHITECTURE_INVARIANTS.map(x => <li key={x} className="text-[11px] leading-5 text-slate-500">• {x}</li>)}</ul>
      </section>

      <div className="rounded-xl border border-white/7 bg-black/15 p-3 text-[10px] leading-5 text-slate-600">Master architecture is a Command Center projection contract. It does not claim live backend truth when authoritative records are unavailable.</div>
    </div>
  </PageContainer>;
}
