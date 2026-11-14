import { useCallback, useEffect, useRef, useState } from 'react';
import { Activity, ArrowRight, Database, RefreshCw, ShieldCheck, Sparkles, Network, CircleAlert } from 'lucide-react';
import { PageContainer } from '../../components/layout/PageContainer';
import { api } from '../../lib/apiClient';
import { CanonicalReadModelError } from '../../components/diagnostics/CanonicalReadModelError';
import { BentoGrid, BentoItem } from '../../components/layout/BentoGrid';
import { useStore } from '../../store/useStore';

const SECTIONS = ['businessHealth','objectives','opportunities','risks','decisions','workforce','operations','outcomes','evidence','governance'];
type Probe = { state: 'RECEIVED' | 'STALE' | 'UNAVAILABLE'; data: any; error?: string };
function sourceTime(data: any) { return value(data?.observedAt ?? data?.observed_at ?? data?.timestamp ?? data?.sampledAt ?? data?.sampled_at ?? data?.updatedAt ?? data?.updated_at); }
function arrayAt(data: any, keys: string[]) { for (const key of keys) if (Array.isArray(data?.[key])) return data[key]; return null; }

function stateTone(state: unknown) {
  const s = String(state ?? '').toUpperCase();
  if (s === 'LIVE') return 'text-emerald-300 border-emerald-300/20 bg-emerald-300/[.05]';
  if (s === 'DEGRADED') return 'text-amber-300 border-amber-300/20 bg-amber-300/[.05]';
  return 'text-slate-400 border-white/[.08] bg-white/[.025]';
}
function value(v: unknown) { return v === null || v === undefined || v === '' ? 'UNKNOWN' : String(v); }

export function SystemSituationPage() {
  const workspaceId = useStore((state) => state.workspaceId);
  const requestVersion = useRef(0);
  const modelRef = useRef<any>(null);
  const [model, setModel] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [modelStale, setModelStale] = useState(false);
  const [lastCompleteRead, setLastCompleteRead] = useState<string>();
  const [lastPartialRead, setLastPartialRead] = useState<string>();
  const [sources, setSources] = useState<{ topology: Probe; deepHealth: Probe }>({ topology: { state: 'UNAVAILABLE', data: null }, deepHealth: { state: 'UNAVAILABLE', data: null } });
  const load = useCallback(async () => {
    const requestedWorkspace = workspaceId;
    const version = ++requestVersion.current;
    if (!requestedWorkspace) {
      setLoading(false);
      setError('Select a workspace before loading the canonical workspace situation.');
      return;
    }

    setLoading(true);
    const results = await Promise.allSettled([api.getCommandCenterReadModel(), api.getSystemTopology(), api.getDeepHealth()]);
    if (version !== requestVersion.current || useStore.getState().workspaceId !== requestedWorkspace) return;

    const errors: string[] = [];
    const valid = (payload: any) => payload && typeof payload === 'object' && !Array.isArray(payload) && payload.ok !== false && typeof payload.error !== 'string';
    const modelResult = results[0];
    if (modelResult.status === 'fulfilled' && valid(modelResult.value)) {
      setModel(modelResult.value);
      modelRef.current = modelResult.value;
      setModelStale(false);
    } else {
      errors.push('canonical read model');
      setModelStale(Boolean(modelRef.current));
    }

    const topologyResult = results[1];
    const healthResult = results[2];
    if (!(topologyResult.status === 'fulfilled' && valid(topologyResult.value))) errors.push('topology');
    if (!(healthResult.status === 'fulfilled' && valid(healthResult.value))) errors.push('deep health');
    setSources((previous) => ({
      topology: topologyResult.status === 'fulfilled' && valid(topologyResult.value)
        ? { state: 'RECEIVED', data: topologyResult.value }
        : previous.topology.data
          ? { state: 'STALE', data: previous.topology.data, error: 'Latest topology refresh failed; retained snapshot may be stale.' }
          : { state: 'UNAVAILABLE', data: null, error: topologyResult.status === 'rejected' && topologyResult.reason instanceof Error ? topologyResult.reason.message : 'Topology source unavailable' },
      deepHealth: healthResult.status === 'fulfilled' && valid(healthResult.value)
        ? { state: 'RECEIVED', data: healthResult.value }
        : previous.deepHealth.data
          ? { state: 'STALE', data: previous.deepHealth.data, error: 'Latest deep-health refresh failed; retained snapshot may be stale.' }
          : { state: 'UNAVAILABLE', data: null, error: healthResult.status === 'rejected' && healthResult.reason instanceof Error ? healthResult.reason.message : 'Deep health source unavailable' },
    }));

    const readAt = new Date().toISOString();
    setError(errors.length ? 'Partial refresh. Unavailable sources: ' + errors.join(', ') + '. Last-known evidence is retained for this workspace.' : null);
    if (errors.length === 0) {
      setLastCompleteRead(readAt);
      setLastPartialRead(undefined);
    } else {
      setLastPartialRead(readAt);
    }
    setLoading(false);
  }, [workspaceId]);

  useEffect(() => {
    requestVersion.current += 1;
    modelRef.current = null;
    setModel(null);
    setModelStale(false);
    setSources({ topology: { state: 'UNAVAILABLE', data: null }, deepHealth: { state: 'UNAVAILABLE', data: null } });
    setError(null);
    setLastCompleteRead(undefined);
    setLastPartialRead(undefined);
    void load();
    return () => { requestVersion.current += 1; };
  }, [load]);

  const sections = model?.sections ?? {};
  const topologyNodes = arrayAt(sources.topology.data, ['nodes','services','components','engines','items']);
  const topologyEdges = arrayAt(sources.topology.data, ['edges','links','dependencies','relationships']);
  const healthState = sources.deepHealth.data?.state ?? sources.deepHealth.data?.status ?? sources.deepHealth.data?.health ?? sources.deepHealth.data?.overallStatus;
  return <PageContainer><div className="space-y-5">
    <header className="relative overflow-hidden rounded-[2rem] border border-cyan-300/15 bg-[radial-gradient(circle_at_80%_0%,rgba(34,211,238,.10),transparent_36%),linear-gradient(135deg,rgba(34,211,238,.055),transparent_55%)] p-5 sm:p-6">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between"><div><div className="mb-2 flex items-center gap-2 text-[10px] font-mono uppercase tracking-[.22em] text-cyan-300"><Activity className="h-4 w-4"/> KDO / SITUATION / CANONICAL READ MODEL</div><h1 className="text-3xl font-semibold tracking-[-.03em] text-white sm:text-4xl">System Situation</h1><p className="mt-3 max-w-3xl text-sm leading-6 text-slate-400">The operator's read-only view over authoritative KDO state. Missing upstream truth stays unknown; this page does not infer health or grant command authority.</p></div><button type="button" onClick={() => void load()} disabled={loading} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[.05] px-4 text-xs font-medium text-slate-200"><RefreshCw className={loading ? 'h-3.5 w-3.5 animate-spin' : 'h-3.5 w-3.5'}/> Refresh evidence</button></div>
    </header>
    {error && (model ? <div role="status" className="rounded-xl border border-amber-400/20 bg-amber-400/[.04] p-3 text-xs text-amber-200">{error}{modelStale ? ' The canonical model is a retained snapshot.' : ''}</div> : <CanonicalReadModelError error={error} onRetry={() => void load()} />)}
    <section className="rounded-2xl border border-white/[.08] bg-white/[.02] p-4 sm:p-5">
      <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[.18em] text-cyan-300"><Network className="h-4 w-4"/> Independent backend evidence</div>
      <p className="mt-2 text-xs leading-5 text-slate-500">A successful request means a source responded; it does not certify service health, topology completeness, or command readiness.</p>
      <div className="mt-4 grid gap-3 md:grid-cols-3">
        <SourceCard title="Canonical read model" state={modelStale ? 'STALE' : model ? 'RECEIVED' : loading ? 'LOADING' : 'UNAVAILABLE'} observed={sourceTime(model)} detail={model ? `schema ${value(model.schema)} · workspace ${value(model.workspaceId)}` : error ?? 'No canonical payload received'} />
        <SourceCard title="Topology" state={sources.topology.state} observed={sourceTime(sources.topology.data)} detail={sources.topology.state === 'UNAVAILABLE' ? sources.topology.error ?? 'No topology response' : `${topologyNodes ? topologyNodes.length + ' observed nodes' : 'Node collection not recognized'} · ${topologyEdges ? topologyEdges.length + ' observed relationships' : 'Relationship collection not recognized'}`} />
        <SourceCard title="Deep health" state={sources.deepHealth.state} observed={sourceTime(sources.deepHealth.data)} detail={sources.deepHealth.state === 'UNAVAILABLE' ? sources.deepHealth.error ?? 'No health response' : `Backend-reported state: ${value(healthState)}`} />
      </div>
      {sources.topology.state === 'RECEIVED' && !topologyNodes && <p className="mt-3 flex items-start gap-2 text-[11px] leading-5 text-amber-200"><CircleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0"/>Topology responded, but this UI could not identify a known node collection in its payload. The page will not fabricate a topology count.</p>}
    </section>
    <BentoGrid className="grid-cols-2 sm:grid-cols-4 md:auto-rows-[120px]" aria-label="System situation summary">
      <BentoItem span="stat"><Metric label="MODEL STATE" value={value(model?.state)} /></BentoItem>
      <BentoItem span="stat"><Metric label="LIVE SECTIONS" value={value(model?.summary?.live)} /></BentoItem>
      <BentoItem span="stat"><Metric label="UNKNOWN" value={value(model?.summary?.unknown)} /></BentoItem>
      <BentoItem span="stat"><Metric label="AUTHORITY" value={model?.authority?.actionAuthorityGranted === false ? 'READ ONLY' : 'UNKNOWN'} /></BentoItem>
    </BentoGrid>
    {(lastCompleteRead || lastPartialRead) && <div className="text-[10px] font-mono text-slate-500">Last complete read: {lastCompleteRead ? new Date(lastCompleteRead).toLocaleString() : "NOT CONFIRMED"}{lastPartialRead ? " · Latest partial read: " + new Date(lastPartialRead).toLocaleString() : ""}</div>}
    <section className="rounded-[2rem] border border-white/[.08] bg-white/[.02] p-4 sm:p-5">
      <div className="flex items-center justify-between gap-3"><div><div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[.18em] text-cyan-300"><Database className="h-4 w-4"/> Authoritative sections</div><p className="mt-1 text-xs text-slate-600">Schema: {value(model?.schema)} · workspace: {value(model?.workspaceId)}</p></div><ShieldCheck className="h-5 w-5 text-emerald-300/70"/></div>
      <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">{SECTIONS.map((key) => { const s = sections[key] ?? {}; return <article key={key} className="rounded-2xl border border-white/[.07] bg-black/15 p-4"><div className="flex items-center justify-between gap-3"><span className="text-[10px] font-mono uppercase tracking-[.16em] text-slate-500">{key}</span><span className={`rounded-full border px-2 py-1 text-[9px] font-mono ${stateTone(s.state)}`}>{value(s.state)}</span></div><div className="mt-3 text-xs text-slate-300">Authority: {value(s.authoritySource)}</div><div className="mt-1 text-[10px] text-slate-600">Data class: {value(s.dataClass)} · confidence: {value(s.confidence)}</div><div className="mt-3 rounded-xl border border-white/[.05] bg-white/[.015] p-3 text-[10px] leading-5 text-slate-500">{s.data && Object.keys(s.data).length ? `${Object.keys(s.data).length} observed fields` : 'No authoritative data exposed'}</div></article>; })}</div>
    </section>
    <section className="rounded-2xl border border-cyan-300/10 bg-cyan-300/[.02] p-4 text-xs leading-6 text-slate-500"><Sparkles className="mr-2 inline h-3.5 w-3.5 text-cyan-300"/> Situation is a projection, not an execution engine. Consequential commands remain behind KCPG, governance, Action Kernel, durable outbox, connector/provider and reconciliation boundaries.</section>
    <div className="flex items-center gap-2 text-[9px] font-mono uppercase tracking-[.16em] text-slate-700"><span>OBSERVE</span><ArrowRight className="h-3 w-3"/><span>UNDERSTAND</span><ArrowRight className="h-3 w-3"/><span>GOVERN</span></div>
  </div></PageContainer>;
}
function Metric({label,value:val}:{label:string;value:unknown}) { return <div className="rounded-2xl border border-white/[.08] bg-white/[.025] p-4"><div className="text-[9px] font-mono tracking-[.18em] text-slate-600">{label}</div><div className="mt-2 text-xl font-semibold text-white">{String(val)}</div></div>; }

function SourceCard({title,state,observed,detail}:{title:string;state:string;observed:string;detail:string}) {
  const unavailable = state === 'UNAVAILABLE';
  const stale = state === 'STALE';
  return <article className="rounded-xl border border-white/[.07] bg-black/15 p-3">
    <div className="flex items-center justify-between gap-2"><span className="text-xs font-medium text-slate-200">{title}</span><span className={`rounded-full border px-2 py-1 text-[9px] font-mono ${unavailable ? 'border-rose-300/20 text-rose-200' : stale ? 'border-amber-300/20 text-amber-200' : state === 'RECEIVED' ? 'border-cyan-300/20 text-cyan-200' : 'border-white/10 text-slate-400'}`}>{state}</span></div>
    <div className="mt-3 text-[10px] font-mono uppercase tracking-wider text-slate-600">Source timestamp</div><div className="mt-1 break-words text-[11px] text-slate-300">{observed}</div>
    <div className="mt-2 break-words text-[11px] leading-5 text-slate-500">{detail}</div>
  </article>;
}
