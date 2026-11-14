import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import '../../styles/elite-operations-workspaces.css';
import { Activity, CheckCircle2, CircleAlert, Command, RefreshCw, ShieldCheck, Workflow } from 'lucide-react';
import { PageContainer } from '../../components/layout/PageContainer';
import { api } from '../../lib/apiClient';
import { CANONICAL_CONTROL_COMMANDS } from '../../lib/generatedControlCommands';
import type { ControlCommandDefinition } from '../../lib/controlPlaneCommands';
import { projectCapabilityLifecycle, type CapabilityLifecycleProjection } from '../../contracts/capabilityLifecycle';
import { useStore } from '../../store/useStore';
import { BentoGrid, BentoItem } from '../../components/layout/BentoGrid';

type LoadState = 'idle' | 'loading' | 'loaded' | 'error';

type BackendCommand = Partial<ControlCommandDefinition> & {
  id?: string;
  name?: string;
  label?: string;
  description?: string;
  risk?: string;
  requiredRole?: string;
  required_role?: string;
  scopes?: string[];
  workspaceRequired?: boolean;
  workspace_required?: boolean;
};

function commandCollectionObserved(payload: unknown): boolean {
  const value = payload as any;
  return Array.isArray(value) || Array.isArray(value?.commands) || Array.isArray(value?.data?.commands);
}

function normalizeCommands(payload: unknown): BackendCommand[] {
  const value = payload as any;
  const candidates = Array.isArray(value)
    ? value
    : Array.isArray(value?.commands)
      ? value.commands
      : Array.isArray(value?.data?.commands)
        ? value.data.commands
        : [];
  return candidates.filter((item: unknown): item is BackendCommand => Boolean(item && typeof item === 'object'));
}

function riskTone(risk: string | undefined): string {
  const normalized = String(risk ?? 'unknown').toLowerCase();
  if (normalized === 'safe') return 'border-emerald-400/25 bg-emerald-400/10 text-emerald-300';
  if (normalized === 'dangerous' || normalized === 'critical') return 'border-rose-400/25 bg-rose-400/10 text-rose-300';
  if (normalized === 'caution' || normalized === 'medium' || normalized === 'high') return 'border-amber-400/25 bg-amber-400/10 text-amber-300';
  return 'border-slate-400/20 bg-slate-400/5 text-slate-400';
}

function normalizeCommand(item: BackendCommand): Required<Pick<BackendCommand, 'id' | 'label' | 'description'>> & BackendCommand {
  return {
    ...item,
    id: String(item.id ?? item.name ?? 'unknown'),
    label: String(item.label ?? item.name ?? item.id ?? 'Unknown command'),
    description: String(item.description ?? 'No authoritative description supplied.'),
  };
}

function domainOf(id: string): string {
  const [domain] = id.split('.');
  return domain || 'system';
}

function SourceBadge({ live }: { live: boolean }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-mono uppercase tracking-wider ${live ? 'border-emerald-400/25 bg-emerald-400/10 text-emerald-300' : 'border-amber-400/25 bg-amber-400/10 text-amber-300'}`}>
      {live ? <CheckCircle2 className="h-3 w-3" /> : <CircleAlert className="h-3 w-3" />}
      {live ? 'backend registry' : 'backend unavailable'}
    </span>
  );
}

export function CapabilitiesPage() {
  const workspaceId = useStore((state) => state.workspaceId);
  const requestVersion = useRef(0);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [lastPartialRead, setLastPartialRead] = useState<string | null>(null);
  const [backendCommands, setBackendCommands] = useState<BackendCommand[]>([]);
  const [backendRegistryObserved, setBackendRegistryObserved] = useState(false);
  const [readModel, setReadModel] = useState<any>(null);
  const [state, setState] = useState<LoadState>('idle');
  const [query, setQuery] = useState('');
  const [domain, setDomain] = useState('all');
  const [lastSync, setLastSync] = useState<string | null>(null);

  const load = useCallback(async () => {
    const requestedWorkspace = workspaceId;
    const version = ++requestVersion.current;
    setState('loading');
    const [commands, model] = await Promise.allSettled([
      api.getControlCommands(),
      api.getCommandCenterReadModel(),
    ]);
    if (version !== requestVersion.current || useStore.getState().workspaceId !== requestedWorkspace) return;

    const errors: string[] = [];
    const commandPayload = commands.status === 'fulfilled' ? commands.value : null;
    const registryObserved = commands.status === 'fulfilled'
      && commandCollectionObserved(commandPayload)
      && commandPayload?.ok !== false
      && typeof commandPayload?.error !== 'string';
    if (registryObserved) {
      setBackendRegistryObserved(true);
      setBackendCommands(normalizeCommands(commandPayload));
    } else {
      errors.push('runtime command registry');
    }

    const readModelPayload = model.status === 'fulfilled' ? model.value : null;
    const readModelObserved = readModelPayload && typeof readModelPayload === 'object'
      && !Array.isArray(readModelPayload) && readModelPayload.ok !== false
      && typeof readModelPayload.error !== 'string';
    if (readModelObserved) setReadModel(readModelPayload);
    else errors.push('command center read model');

    const observed = readModelObserved
      ? readModelPayload.observedAt ?? readModelPayload.observed_at ?? readModelPayload.timestamp
      : registryObserved ? commandPayload?.observedAt ?? commandPayload?.observed_at ?? commandPayload?.timestamp : null;
    const readAt = new Date().toISOString();
    if (errors.length === 0) {
      setLastSync(typeof observed === 'string' ? observed : readAt);
      setLastPartialRead(null);
    } else {
      setLastPartialRead(readAt);
    }
    setLoadError(errors.length ? 'Partial refresh. Unavailable sources: ' + errors.join(', ') + '. Previously observed runtime evidence is retained; unavailable truth remains UNKNOWN.' : null);
    setState(registryObserved ? 'loaded' : 'error');
  }, [workspaceId]);

  useEffect(() => {
    requestVersion.current += 1;
    setBackendCommands([]);
    setBackendRegistryObserved(false);
    setReadModel(null);
    setLastSync(null);
    setLastPartialRead(null);
    setLoadError(null);
    setState('loading');
    void load();
    return () => { requestVersion.current += 1; };
  }, [load]);

  const commands = useMemo(() => {
    // The generated registry is the compile-time contract. The backend registry
    // is authoritative at runtime. If the runtime endpoint is unavailable we
    // still show the contract, explicitly marked as not runtime-observed.
    const source = backendRegistryObserved
      ? backendCommands.map(normalizeCommand)
      : CANONICAL_CONTROL_COMMANDS.map(normalizeCommand);

    const search = query.trim().toLowerCase();
    return source.filter((item) => {
      const matchesSearch = !search || `${item.id} ${item.label} ${item.description}`.toLowerCase().includes(search);
      const matchesDomain = domain === 'all' || domainOf(item.id) === domain;
      return matchesSearch && matchesDomain;
    });
  }, [backendCommands, backendRegistryObserved, query, domain]);

  const domains = useMemo(() => {
    const source = backendRegistryObserved ? backendCommands : CANONICAL_CONTROL_COMMANDS;
    return Array.from(new Set(source.map((item) => domainOf(String(item.id ?? 'system'))))).sort();
  }, [backendCommands, backendRegistryObserved]);

  const commandCount = commands.length;
  const dangerous = commands.filter((item) => ['dangerous', 'critical'].includes(String(item.risk ?? '').toLowerCase())).length;
  const workspaceScoped = commands.filter((item) => Boolean(item.workspaceRequired ?? item.workspace_required)).length;
  const readModelState = String(readModel?.state ?? readModel?.status ?? 'UNKNOWN').toUpperCase();
  const lifecycle = useMemo<CapabilityLifecycleProjection[]>(() => commands.map((item) => projectCapabilityLifecycle(String(item.id), backendRegistryObserved)), [commands, backendRegistryObserved]);
  const lifecycleCounts = useMemo(() => ({
    internal: lifecycle.filter((item) => item.state === 'internal_only').length,
    implemented: lifecycle.filter((item) => item.state === 'implemented').length,
    certified: lifecycle.filter((item) => item.state === 'certified').length,
    customer: lifecycle.filter((item) => item.customerExposed === true).length,
  }), [lifecycle]);

  return (
    <PageContainer>
      <div className="elite-capabilities-page space-y-5">
        <header className="rounded-3xl border border-cyan-400/15 bg-gradient-to-br from-cyan-400/[0.08] via-transparent to-violet-400/[0.06] p-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <div className="mb-2 flex items-center gap-2 text-[10px] font-mono uppercase tracking-[.22em] text-cyan-300">
                <Command className="h-4 w-4" />
                KDO / SYSTEM COMMAND CENTER / CAPABILITY FOUNDATION
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="text-2xl font-semibold text-white sm:text-3xl">Capability Registry</h1>
                <SourceBadge live={backendRegistryObserved} />
              </div>
              <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-400">
                The internal control plane's authoritative inventory of governed command capabilities. This surface observes the runtime command registry; it does not invent customer-facing capabilities or promote anything automatically.
              </p>
            </div>
            <button onClick={() => void load()} disabled={state === 'loading'} className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-slate-200 hover:bg-white/[0.07] disabled:opacity-50">
              <RefreshCw className={`h-3.5 w-3.5 ${state === 'loading' ? 'animate-spin' : ''}`} />
              Refresh registry
            </button>
          </div>
        </header>

        <BentoGrid className="grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 md:auto-rows-[135px]" aria-label="Capability registry overview">
          <BentoItem span="stat"><Metric label="COMMAND CAPABILITIES" value={commandCount} detail={backendRegistryObserved ? 'runtime registry observed' : 'compile-time contract only'} icon={<Command className="h-4 w-4" />} /></BentoItem>
          <BentoItem span="stat"><Metric label="DANGEROUS" value={dangerous} detail="requires elevated governance" icon={<ShieldCheck className="h-4 w-4" />} /></BentoItem>
          <BentoItem span="stat"><Metric label="WORKSPACE SCOPED" value={workspaceScoped} detail="requires workspace context" icon={<Workflow className="h-4 w-4" />} /></BentoItem>
          <Metric label="READ MODEL" value={readModelState} detail={lastSync ? `synced ${new Date(lastSync).toLocaleTimeString()}` : 'not synchronized'} icon={<Activity className="h-4 w-4" />} />
          <Metric label="INTERNAL" value={lifecycleCounts.internal} detail="runtime-visible, not certified" icon={<ShieldCheck className="h-4 w-4" />} />
        </BentoGrid>
        {loadError && <div role="status" className="rounded-xl border border-amber-400/20 bg-amber-400/[.04] p-3 text-xs text-amber-200">{loadError}{lastPartialRead && <span className="block mt-1 text-[10px] text-amber-200/70">Latest partial read: {new Date(lastPartialRead).toLocaleString()}</span>}</div>}

        <section className="rounded-2xl border border-white/10 bg-white/[0.025] p-4">
          <div className="flex flex-col gap-3 md:flex-row">
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search capability, command or description…" className="min-w-0 flex-1 rounded-xl border border-white/10 bg-black/20 px-3 py-2.5 text-sm text-slate-200 outline-none placeholder:text-slate-600 focus:border-cyan-400/40" />
            <select value={domain} onChange={(event) => setDomain(event.target.value)} className="rounded-xl border border-white/10 bg-black/20 px-3 py-2.5 text-sm text-slate-200 outline-none">
              <option value="all">All domains</option>
              {domains.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </div>
        </section>

        {state === 'error' && (
          <div className="rounded-2xl border border-amber-400/20 bg-amber-400/[0.05] p-4 text-sm text-amber-200">
            The runtime command registry could not be observed. The page is showing the checked-in command contract instead; this is not proof that the runtime is healthy.
          </div>
        )}

        <section className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.025]">
          <div className="border-b border-white/10 px-4 py-3">
            <div className="text-[10px] font-mono uppercase tracking-[.18em] text-slate-500">GOVERNED CAPABILITIES</div>
            <div className="mt-1 text-sm text-slate-300">Runtime command definitions are the current authoritative execution surface.</div>
          </div>
          <div className="divide-y divide-white/[0.06]">
            {commands.map((item) => (
              <article key={item.id} className="grid gap-3 px-4 py-4 lg:grid-cols-[1.6fr_.8fr_.8fr_1.5fr] lg:items-center">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm text-cyan-200">{item.id}</span>
                    <span className={`rounded-full border px-2 py-0.5 text-[9px] font-mono uppercase tracking-wider ${riskTone(item.risk)}`}>{String(item.risk ?? 'unknown')}</span>
                  </div>
                  <div className="mt-1 text-sm font-medium text-white">{item.label}</div>
                  <div className="mt-1 text-xs leading-5 text-slate-500">{item.description}</div>
                </div>
                <Meta label="Role" value={String(item.requiredRole ?? item.required_role ?? 'unknown')} />
                <Meta label="Workspace" value={(item.workspaceRequired ?? item.workspace_required) ? 'required' : 'not required'} />
                <div>
                  <div className="text-[9px] font-mono uppercase tracking-[.16em] text-slate-600">Lifecycle</div>
                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    <span className="rounded-full border border-cyan-400/20 bg-cyan-400/10 px-2 py-0.5 text-[9px] font-mono uppercase tracking-wider text-cyan-300">{lifecycle.find((entry) => entry.capabilityId === item.id)?.state.replaceAll('_', ' ') ?? 'unknown'}</span>
                    <span className="text-[10px] text-slate-600">not certification</span>
                  </div>
                </div>
              </article>
            ))}
            {commands.length === 0 && <div className="p-8 text-center text-sm text-slate-500">{backendRegistryObserved && !query.trim() && domain === 'all' ? 'The backend command registry explicitly returned no commands.' : 'No capabilities match the current filter.'}</div>}
          </div>
        </section>

        <section className="rounded-2xl border border-amber-400/15 bg-amber-400/[0.035] p-4">
          <div className="text-[10px] font-mono uppercase tracking-[.18em] text-amber-300">Lifecycle authority boundary</div>
          <p className="mt-2 max-w-4xl text-sm leading-6 text-slate-400">V2.35 deliberately refuses to infer OPERATIONAL, CERTIFIED, or CUSTOMER ENABLED from a command merely appearing in the runtime registry. The current backend does not yet expose a persisted capability lifecycle contract, so these states remain unavailable rather than being fabricated.</p>
        </section>

        <section className="grid gap-4 lg:grid-cols-3">
          <FoundationCard title="1 · Registry" text="A capability must exist in the authoritative command contract before the Control Plane can present it as an executable system capability." />
          <FoundationCard title="2 · Proving ground" text="Execution, evidence, failure handling and reconciliation will be exercised here before a capability is exposed through the customer application." />
          <FoundationCard title="3 · Promotion" text="Customer exposure is deliberately not inferred from the presence of a command. Certification and promotion gates will be added as the capability lifecycle becomes durable." />
        </section>
      </div>
    </PageContainer>
  );
}

function Metric({ label, value, detail, icon }: { label: string; value: string | number; detail: string; icon: React.ReactNode }) {
  return <div className="rounded-2xl border border-white/10 bg-white/[0.025] p-4"><div className="flex items-center gap-2 text-[10px] font-mono tracking-[.16em] text-slate-500">{icon}{label}</div><div className="mt-2 text-2xl font-semibold text-white">{value}</div><div className="mt-1 text-[11px] text-slate-500">{detail}</div></div>;
}

function Meta({ label, value }: { label: string; value: string }) {
  return <div><div className="text-[9px] font-mono uppercase tracking-[.16em] text-slate-600">{label}</div><div className="mt-1 break-words text-xs text-slate-300">{value}</div></div>;
}

function FoundationCard({ title, text }: { title: string; text: string }) {
  return <div className="rounded-2xl border border-cyan-400/10 bg-cyan-400/[0.025] p-4"><div className="text-xs font-mono uppercase tracking-[.16em] text-cyan-300">{title}</div><p className="mt-2 text-sm leading-6 text-slate-400">{text}</p></div>;
}
