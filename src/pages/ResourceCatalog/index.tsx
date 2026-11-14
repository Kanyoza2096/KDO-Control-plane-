import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Boxes, CircleAlert, CircleHelp, RefreshCw, Search, ShieldCheck } from 'lucide-react';
import { PageContainer } from '../../components/layout/PageContainer';
import { ResourceSection } from '../../components/control-plane/ResourceSection';
import { Card } from '../../components/ui/Card';
import { BentoGrid, BentoItem } from '../../components/layout/BentoGrid';
import { api } from '../../lib/apiClient';
import { useStore } from '../../store/useStore';
import { CONTROL_PLANE_RESOURCES, type ControlPlaneResourceKind } from '../../lib/controlPlaneResources';
import { buildCatalogRecord, type ResourceCatalogRecord } from '../../contracts/resourceCatalog';

type Filter = 'all' | ControlPlaneResourceKind;
const rows = (payload: any, keys: string[]) => Array.isArray(payload) ? payload : keys.reduce((found, key) => found.length ? found : (Array.isArray(payload?.[key]) ? payload[key] : []), [] as any[]);
const hasRows = (payload: any, keys: string[]) => Array.isArray(payload) || keys.some((key) => Array.isArray(payload?.[key]));
const failed = (payload: any) => !payload || typeof payload !== 'object' || payload.ok === false || typeof payload.error === 'string';
const stamp = (payload: any) => typeof (payload?.observedAt ?? payload?.observed_at ?? payload?.timestamp) === 'string' ? (payload.observedAt ?? payload.observed_at ?? payload.timestamp) : undefined;
const lifecycleTone = (v: string) => v === 'ACTIVE' ? 'text-emerald-300 border-emerald-400/20 bg-emerald-400/[.05]' : v === 'CERTIFIED' ? 'text-cyan-300 border-cyan-400/20 bg-cyan-400/[.05]' : v === 'BOUND' ? 'text-sky-300 border-sky-400/20 bg-sky-400/[.05]' : v === 'NOT_BOUND' ? 'text-amber-300 border-amber-400/20 bg-amber-400/[.05]' : 'text-slate-400 border-white/10 bg-white/[.02]';

export function ResourceCatalogPage() {
  const workspaceId = useStore((state) => state.workspaceId);
  const requestVersion = useRef(0);
  const [records, setRecords] = useState<ResourceCatalogRecord[]>([]);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [loading, setLoading] = useState(false);
  const [runtimeObserved, setRuntimeObserved] = useState(false);
  const [sourceAvailability, setSourceAvailability] = useState<Partial<Record<ControlPlaneResourceKind, boolean>>>({ provider: false, connector: false, capability: false, workspace: false });
  const [lastObserved, setLastObserved] = useState<string>();
  const [lastPartialRead, setLastPartialRead] = useState<string>();
  const [loadErrors, setLoadErrors] = useState<string[]>([]);

  const load = useCallback(async () => {
    const requestedWorkspace = workspaceId;
    const version = ++requestVersion.current;
    if (!requestedWorkspace) {
      setLoading(false);
      setLoadErrors(['workspace context']);
      return;
    }

    setLoading(true);
    const results = await Promise.allSettled([
      api.getProviderCatalog(),
      api.getConnectorFabricReadModel(),
      api.getCapabilities(),
      api.getWorkspaces(),
    ]);
    if (version !== requestVersion.current || useStore.getState().workspaceId !== requestedWorkspace) return;

    const sources: Array<{ kind: ControlPlaneResourceKind; result: PromiseSettledResult<any>; keys: string[]; label: string }> = [
      { kind: 'provider', result: results[0], keys: ['providers', 'items', 'data'], label: 'provider catalog' },
      { kind: 'connector', result: results[1], keys: ['connectors', 'items', 'data', 'bindings'], label: 'connector inventory' },
      { kind: 'capability', result: results[2], keys: ['capabilities', 'items', 'data'], label: 'capability registry' },
      { kind: 'workspace', result: results[3], keys: ['workspaces', 'items', 'data'], label: 'workspace registry' },
    ];
    const updates = new Map<ControlPlaneResourceKind, ResourceCatalogRecord[]>();
    const errors: string[] = [];

    for (const source of sources) {
      const payload = source.result.status === 'fulfilled' ? source.result.value : null;
      if (source.result.status !== 'fulfilled' || failed(payload) || !hasRows(payload, source.keys)) {
        errors.push(source.label);
        continue;
      }
      updates.set(source.kind, rows(payload, source.keys).map((item, index) => buildCatalogRecord(source.kind, item, index, stamp(payload))));
    }

    setRecords((previous) => {
      let next = previous;
      for (const [kind, replacement] of updates) next = [...next.filter((record) => record.kind !== kind), ...replacement];
      return next;
    });
    if (updates.size > 0) {
      setRuntimeObserved(true);
      setSourceAvailability((previous) => {
        const next = { ...previous };
        for (const kind of updates.keys()) next[kind] = true;
        return next;
      });
    }
    setLoadErrors(errors);
    const observed = sources
      .filter((source) => updates.has(source.kind))
      .map((source) => source.result.status === 'fulfilled' ? stamp(source.result.value) : undefined)
      .find(Boolean);
    const readAt = new Date().toISOString();
    if (errors.length === 0) {
      setLastObserved(observed ?? readAt);
      setLastPartialRead(undefined);
    } else {
      setLastPartialRead(readAt);
    }
    setLoading(false);
  }, [workspaceId]);

  useEffect(() => {
    requestVersion.current += 1;
    setRecords([]);
    setRuntimeObserved(false);
    setSourceAvailability({ provider: false, connector: false, capability: false, workspace: false });
    setLastObserved(undefined);
    setLastPartialRead(undefined);
    setLoadErrors([]);
    void load();
    return () => { requestVersion.current += 1; };
  }, [load]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return records.filter((record) => (filter === 'all' || record.kind === filter)
      && (!q || `${record.kind} ${record.id} ${record.name} ${record.description ?? ''}`.toLowerCase().includes(q)));
  }, [records, query, filter]);
  const observedKinds = Object.values(sourceAvailability).filter(Boolean).length;

  return <PageContainer><section className="w-full min-w-0 kdo-phase7-resource-catalog">
    <header className="border-b border-white/8 bg-slate-950/35 px-3 py-4 sm:px-4 md:px-6 md:py-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between"><div className="min-w-0"><div className="mb-2 flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[.14em] text-cyan-400/70"><Boxes className="h-3.5 w-3.5" /> Platform inventory</div><h1 className="text-xl font-semibold tracking-tight text-slate-100 sm:text-2xl">Resource Catalog</h1><p className="mt-1 max-w-3xl text-sm leading-6 text-slate-400">A unified operator index of KDO resources. Definitions come from the Command Center contract; runtime records appear only when an authoritative backend source exposes them.</p></div><button type="button" onClick={() => void load()} disabled={loading} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[.03] px-4 text-xs font-semibold text-slate-200"><RefreshCw className={loading ? 'h-3.5 w-3.5 animate-spin' : 'h-3.5 w-3.5'} />{loading ? 'Refreshing…' : 'Refresh inventory'}</button></div>
      <div className="mt-4 flex flex-wrap gap-2"><span className="kdo-vx-status text-cyan-300"><ShieldCheck className="h-3.5 w-3.5" />{runtimeObserved ? (loadErrors.length ? 'Runtime partially observed' : 'Runtime observed') : 'Runtime unknown'}</span><span className="kdo-vx-status text-slate-400">{records.length} observed records</span><span className="kdo-vx-status text-slate-500">{observedKinds}/{CONTROL_PLANE_RESOURCES.length} kinds observed</span><span className="kdo-vx-meta">Workspace {workspaceId || 'UNBOUND'}</span>{lastObserved && <span className="kdo-vx-meta">Last complete read {new Date(lastObserved).toLocaleString()}</span>}</div>
    </header>
    <div className="space-y-5 px-3 py-4 sm:px-4 md:px-6">
      {loadErrors.length > 0 && <div role="status" className="rounded-xl border border-amber-400/20 bg-amber-400/[.04] p-3 text-xs text-amber-200">Partial inventory refresh. Unavailable sources: {loadErrors.join(', ')}. Last-known records for those sources are retained and may be stale.{lastPartialRead && <span className="block mt-1 text-[10px] text-amber-200/70">Latest partial read {new Date(lastPartialRead).toLocaleString()}</span>}</div>}
      <ResourceSection title="Resource classes" description="The catalog vocabulary is structural metadata. It does not grant authority or change lifecycle state.">
        <BentoGrid className="grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 md:auto-rows-[125px]" aria-label="Resource class inventory">
          {CONTROL_PLANE_RESOURCES.map((resource) => {
            const count = records.filter((record) => record.kind === resource.kind).length;
            const selected = filter === resource.kind;
            return <BentoItem key={resource.kind} span="stat"><button type="button" onClick={() => setFilter(selected ? 'all' : resource.kind)} className={`h-full w-full rounded-xl border p-3 text-left transition ${selected ? 'border-cyan-400/30 bg-cyan-400/[.05]' : 'border-white/[.08] bg-white/[.02] hover:bg-white/[.035]'}`}><div className="flex items-center justify-between gap-2"><span className="text-xs font-semibold text-slate-200">{resource.label}</span><span className="font-mono text-[10px] text-slate-500">{sourceAvailability[resource.kind] ? count : '—'}</span></div><p className="mt-2 text-[11px] leading-5 text-slate-500">{resource.description}</p></button></BentoItem>;
          })}
        </BentoGrid>
      </ResourceSection>
      <ResourceSection title="Inventory" description="Search and filter observed records. Missing upstream data is not synthesized in the browser.">
        <div className="flex flex-col gap-2 sm:flex-row"><label className="relative min-w-0 flex-1"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-600" /><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search resource name, ID, type…" className="h-11 w-full rounded-xl border border-white/10 bg-black/15 pl-10 pr-3 text-sm text-slate-200 outline-none placeholder:text-slate-600 focus:border-cyan-300/30" /></label><select value={filter} onChange={event => setFilter(event.target.value as Filter)} className="h-11 rounded-xl border border-white/10 bg-slate-950 px-3 text-xs text-slate-300 outline-none"><option value="all">All resource types</option>{CONTROL_PLANE_RESOURCES.map(resource => <option key={resource.kind} value={resource.kind}>{resource.label}</option>)}</select></div>
        <div className="mt-3 space-y-2">{visible.length === 0 ? <div className="flex items-start gap-3 rounded-xl border border-amber-400/15 bg-amber-400/[.025] p-4 text-xs leading-5 text-slate-500"><CircleHelp className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" /><span>{records.length === 0 ? (loadErrors.length ? 'No successful inventory snapshot is available.' : 'No authoritative resource records were exposed by the current runtime contract.') : 'No records match the current filter.'}</span></div> : visible.map(record => <Card key={`${record.kind}:${record.id}`} variant="glass" className="p-4"><div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><span className="font-mono text-[10px] uppercase tracking-[.12em] text-cyan-400/70">{record.kind}</span><span className="font-mono text-xs text-slate-500">{record.id}</span></div><div className="mt-1 text-sm font-semibold text-slate-100">{record.name}</div>{record.description && <p className="mt-1 text-xs leading-5 text-slate-500">{record.description}</p>}</div><div className="flex shrink-0 flex-wrap gap-2"><span className={`kdo-vx-status ${lifecycleTone(record.lifecycle)}`}>{record.lifecycle}</span><span className="kdo-vx-status text-slate-400">{record.observation}</span></div></div><div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[10px] font-mono text-slate-600"><span>source: {record.source}</span>{record.workspaceId && <span>workspace: {record.workspaceId}</span>}{record.observedAt && <span>observed: {record.observedAt}</span>}</div></Card>)}</div>
      </ResourceSection>
      <div className="flex items-start gap-3 rounded-xl border border-white/[.08] bg-white/[.015] p-4 text-xs leading-5 text-slate-500"><CircleAlert className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" /><span>The catalog is a projection surface. It cannot bind, certify, activate, revoke, or execute resources. Those decisions remain behind KCPG and the platform's authoritative control plane.</span></div>
    </div>
  </section></PageContainer>;
}
