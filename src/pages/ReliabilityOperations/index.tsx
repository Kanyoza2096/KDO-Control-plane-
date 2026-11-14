import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Activity, AlertTriangle, CheckCircle2, Clock3, ShieldCheck, TriangleAlert, XCircle } from 'lucide-react';
import { ResourceSection } from '../../components/control-plane/ResourceSection';
import { StructuredRecord } from '../../components/ui/StructuredRecord';
import { ResourceShell, type ResourceTab } from '../../components/control-plane/ResourceShell';
import { api } from '../../lib/apiClient';
import { useStore } from '../../store/useStore';
import { BentoGrid, BentoItem } from '../../components/layout/BentoGrid';

const TABS: ResourceTab[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'health', label: 'Health' },
  { id: 'incidents', label: 'Incidents' },
  { id: 'reconciliation', label: 'Reconciliation' },
  { id: 'recovery', label: 'Recovery' },
  { id: 'evidence', label: 'Evidence' },
  { id: 'certification', label: 'Certification' },
];

function value(v: unknown) { return v === undefined || v === null || v === '' ? 'UNKNOWN' : String(v); }
function stateTone(v: unknown) {
  const tokens = String(v ?? '').toUpperCase().split(/[^A-Z0-9_]+/);
  if (['HEALTHY', 'NORMAL', 'VERIFIED', 'READY', 'AVAILABLE', 'OPERATIONAL'].some(x => tokens.includes(x))) return 'text-emerald-300 border-emerald-400/15 bg-emerald-400/5';
  if (['SECURITY_HOLD', 'QUARANTINED', 'BLOCKED', 'FAILED', 'UNAVAILABLE'].some(x => tokens.includes(x))) return 'text-red-300 border-red-400/15 bg-red-400/5';
  if (['DEGRADED', 'RECOVERY', 'RECONCILIATION', 'REQUIRED', 'ATTENTION'].some(x => tokens.includes(x))) return 'text-amber-300 border-amber-400/15 bg-amber-400/5';
  return 'text-slate-300 border-white/8 bg-white/[.02]';
}
function Metric({ label, value: metric, tone }: { label: string; value: unknown; tone?: string }) {
  return <div className={`rounded-2xl border p-3 ${tone ?? 'border-white/8 bg-white/[.02]'}`}><div className="font-mono text-[9px] uppercase tracking-[.14em] text-slate-600">{label}</div><div className="mt-2 break-words text-sm font-semibold text-slate-200">{value(metric)}</div></div>;
}
function JsonBlock({ title, data }: { title: string; data: unknown }) {
  const has = data !== null && data !== undefined && (typeof data !== 'object' || Object.keys(data as object).length > 0);
  return <ResourceSection title={title} eyebrow="AUTHORITATIVE OBSERVATION"><div className="rounded-2xl border border-white/8 bg-black/15 p-4">{has ? <StructuredRecord value={data}/> : <div className="text-xs text-slate-600">No authoritative evidence returned.</div>}</div></ResourceSection>;
}

export function ReliabilityOperationsPage() {
  const workspaceId = useStore(s => s.workspaceId);
  const requestVersion = useRef(0);
  const detailVersion = useRef(0);
  const [tab, setTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastCompleteRead, setLastCompleteRead] = useState<string>();
  const [lastPartialRead, setLastPartialRead] = useState<string>();
  const [situation, setSituation] = useState<any>(null);
  const [monitoring, setMonitoring] = useState<any>(null);
  const [deepHealth, setDeepHealth] = useState<any>(null);
  const [failure, setFailure] = useState<any>(null);
  const [outbox, setOutbox] = useState<any[]>([]);
  const [sourceAvailability, setSourceAvailability] = useState({ situation: false, monitoring: false, deepHealth: false, recovery: false, reconciliation: false });
  const [outboxQuery, setOutboxQuery] = useState('');
  const [outboxStatus, setOutboxStatus] = useState('all');
  const [selectedOutboxId, setSelectedOutboxId] = useState<string | null>(null);
  const [selectedOutboxDetail, setSelectedOutboxDetail] = useState<any>(null);
  const [outboxDetailLoading, setOutboxDetailLoading] = useState(false);
  const [outboxDetailError, setOutboxDetailError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const requestedWorkspace = workspaceId;
    const version = ++requestVersion.current;
    setLoading(true);
    const results = await Promise.allSettled([
      api.getCommandCenterSituation(),
      api.getMonitoringStats(),
      api.getDeepHealth(),
      api.getFailureRecoveryRuns(25),
      requestedWorkspace ? api.getOutbox(requestedWorkspace, 100) : Promise.resolve(null),
    ]);
    if (version !== requestVersion.current || useStore.getState().workspaceId !== requestedWorkspace) return;

    const [s, m, h, f, o] = results;
    const valid = (value: any) => value != null && typeof value === 'object' && value.ok !== false && typeof value.error !== 'string';
    const errors: string[] = [];
    const situationValid = s.status === 'fulfilled' && valid(s.value);
    const monitoringValid = m.status === 'fulfilled' && valid(m.value);
    const healthValid = h.status === 'fulfilled' && valid(h.value);
    const recoveryValid = f.status === 'fulfilled' && valid(f.value) && (Array.isArray(f.value) || Array.isArray(f.value?.runs));
    if (situationValid) setSituation(s.value); else errors.push('operational situation');
    if (monitoringValid) setMonitoring(m.value); else errors.push('monitoring');
    if (healthValid) setDeepHealth(h.value); else errors.push('deep health');
    if (recoveryValid) setFailure(f.value); else errors.push('recovery runs');

    const raw: any = o.status === 'fulfilled' && valid(o.value) ? o.value : null;
    const rows = Array.isArray(raw) ? raw : raw?.items ?? raw?.outbox ?? raw?.data ?? null;
    const outboxObserved = Boolean(requestedWorkspace && Array.isArray(rows));
    if (outboxObserved) setOutbox(rows);
    else errors.push(requestedWorkspace ? 'workspace outbox' : 'workspace outbox (select a workspace)');

    setSourceAvailability((previous) => ({
      situation: previous.situation || situationValid,
      monitoring: previous.monitoring || monitoringValid,
      deepHealth: previous.deepHealth || healthValid,
      recovery: previous.recovery || recoveryValid,
      reconciliation: previous.reconciliation || outboxObserved,
    }));

    const readAt = new Date().toISOString();
    setError(errors.length ? errors.length + ' source(s) unavailable. Unavailable truth remains UNKNOWN; prior snapshots, when available, are retained for this workspace.' : null);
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
    detailVersion.current += 1;
    setSituation(null);
    setMonitoring(null);
    setDeepHealth(null);
    setFailure(null);
    setOutbox([]);
    setSourceAvailability({ situation: false, monitoring: false, deepHealth: false, recovery: false, reconciliation: false });
    setSelectedOutboxId(null);
    setSelectedOutboxDetail(null);
    setOutboxDetailError(null);
    setError(null);
    setLastCompleteRead(undefined);
    setLastPartialRead(undefined);
    void load();
    return () => {
      requestVersion.current += 1;
      detailVersion.current += 1;
    };
  }, [load]);

  const inspectOutboxItem = useCallback(async (itemId: string) => {
    const requestedWorkspace = workspaceId;
    const version = ++detailVersion.current;
    if (!requestedWorkspace || !itemId) return;
    setSelectedOutboxId(itemId);
    setSelectedOutboxDetail(null);
    setOutboxDetailError(null);
    setOutboxDetailLoading(true);
    try {
      const result = await api.getOutboxItem(requestedWorkspace, itemId);
      if (version !== detailVersion.current || useStore.getState().workspaceId !== requestedWorkspace) return;
      if (!result || result.ok === false || typeof result.error === 'string') throw new Error('Outbox detail response was unavailable or malformed.');
      setSelectedOutboxDetail(result);
    } catch (e) {
      if (version === detailVersion.current && useStore.getState().workspaceId === requestedWorkspace) {
        setOutboxDetailError(e instanceof Error ? e.message : 'Outbox detail unavailable; authoritative state remains unknown.');
      }
    } finally {
      if (version === detailVersion.current && useStore.getState().workspaceId === requestedWorkspace) setOutboxDetailLoading(false);
    }
  }, [workspaceId]);

  const normalizedOutboxRows = useMemo(() => outbox.filter((row: any) => {
    const id = String(row?.item_id ?? row?.id ?? row?.outbox_id ?? '');
    const status = String(row?.status ?? row?.state ?? row?.phase ?? 'unknown').toLowerCase();
    const searchable = [id, row?.action, row?.command_id, row?.provider, row?.connector, row?.status, row?.state, row?.phase, row?.decision_id, row?.intent_id].map(v => String(v ?? '')).join(' ').toLowerCase();
    return (outboxStatus === 'all' || status === outboxStatus) && searchable.includes(outboxQuery.trim().toLowerCase());
  }), [outbox, outboxQuery, outboxStatus]);

  const situationData = situation?.situation ?? situation?.data ?? situation ?? {};
  const healthData = deepHealth?.data ?? deepHealth ?? {};
  const monitoringData = monitoring?.data ?? monitoring ?? {};
  const failureRuns = Array.isArray(failure?.runs) ? failure.runs : Array.isArray(failure) ? failure : [];
  const activeRecovery = sourceAvailability.recovery ? failureRuns.filter((r: any) => ['PENDING', 'QUEUED', 'RUNNING', 'IN_PROGRESS', 'RETRYING', 'RECOVERING'].includes(String(r?.status ?? '').toUpperCase())).length : null;
  const uncertain = sourceAvailability.reconciliation ? outbox.filter((r: any) => ['uncertain', 'pending', 'reconciliation', 'unknown'].includes(String(r?.status ?? r?.state ?? r?.phase ?? '').toLowerCase())).length : null;
  const rawIncidentCount = situationData?.incidents?.active ?? situationData?.incidentCount ?? situationData?.incidents_active;
  const incidentCount = ((typeof rawIncidentCount === 'number' || typeof rawIncidentCount === 'string') && rawIncidentCount !== '') && Number.isFinite(Number(rawIncidentCount)) ? Number(rawIncidentCount) : Array.isArray(situationData?.incidents) ? situationData.incidents.length : null;
  const posture = situationData?.posture ?? situationData?.operationalPosture ?? situationData?.state ?? situationData?.status;
  const postureState = String(posture ?? '').toUpperCase();
  const postureTokens = postureState.split(/[^A-Z0-9_]+/);
  const health = ['QUARANTINED', 'BLOCKED', 'SECURITY_HOLD', 'FAILED'].some(token => postureTokens.includes(token)) ? 'blocked' : postureTokens.includes('DEGRADED') ? 'degraded' : ['HEALTHY', 'NORMAL', 'NOMINAL', 'READY', 'OPERATIONAL'].some(token => postureTokens.includes(token)) ? 'healthy' : 'unknown';
  const observedAt = situationData?.observedAt ?? situationData?.observed_at ?? monitoringData?.observedAt;
  const sourceCoverage = sourceAvailability;

  return <ResourceShell resource={{ contractStatus: 'backend-bound', kind: 'reliability', id: 'reliability-operations', name: 'Reliability & Operations', description: 'Unified operational truth across health, incidents, reconciliation, recovery and evidence. This surface observes the platform; it does not become an execution authority.', health: health as any, certification: 'unknown', workspaceId: workspaceId || undefined, observedAt }} tabs={TABS} activeTab={tab} onTabChange={setTab} actions={<button type="button" onClick={() => void load()} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[.03] px-4 text-xs font-semibold text-slate-200"><Activity className="h-3.5 w-3.5" />{loading ? 'Refreshing…' : 'Refresh evidence'}</button>}>
    {error && <div role="status" className="mb-4 rounded-2xl border border-amber-400/15 bg-amber-400/5 p-3 text-xs leading-5 text-amber-200">{error}{lastCompleteRead && <span className="block mt-1 text-[10px] text-amber-200/70">Last complete read: {new Date(lastCompleteRead).toLocaleString()}</span>}</div>}
    {tab === 'overview' && <div className="space-y-6"><ResourceSection title="Operational posture" eyebrow="PHASE 9 SYNTHESIS" description="The most restrictive authoritative posture wins. Missing evidence is never silently converted to healthy."><BentoGrid className="grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 md:auto-rows-[120px]" aria-label="Reliability overview"><BentoItem span="stat"><Metric label="Posture" value={posture} tone={stateTone(posture)} /></BentoItem><BentoItem span="stat"><Metric label="Active incidents" value={incidentCount} tone={incidentCount === null ? stateTone('UNKNOWN') : incidentCount > 0 ? stateTone('DEGRADED') : stateTone('HEALTHY')} /></BentoItem><BentoItem span="stat"><Metric label="Uncertain reconciliation" value={uncertain} tone={uncertain === null ? stateTone('UNKNOWN') : uncertain > 0 ? stateTone('REQUIRED') : stateTone('HEALTHY')} /></BentoItem><BentoItem span="stat"><Metric label="Recovery runs" value={activeRecovery} tone={activeRecovery === null ? stateTone('UNKNOWN') : activeRecovery > 0 ? stateTone('RECOVERY') : stateTone('HEALTHY')} /></BentoItem><BentoItem span="stat"><Metric label="Deep health" value={healthData?.status ?? healthData?.state} tone={stateTone(healthData?.status ?? healthData?.state)} /></BentoItem><BentoItem span="stat"><Metric label="Workspace" value={workspaceId} /></BentoItem></BentoGrid></ResourceSection><ResourceSection title="Reliability plane" eyebrow="CONTROL PLANE"><div className="grid gap-3 md:grid-cols-2 lg:grid-cols-5">{Object.entries(sourceCoverage).map(([k,v]) => <div key={k} className="rounded-2xl border border-white/8 bg-white/[.02] p-3"><div className="text-[9px] font-mono uppercase tracking-wider text-slate-600">{k}</div><div className={`mt-2 text-xs font-semibold ${v ? 'text-emerald-300' : 'text-slate-500'}`}>{v ? 'OBSERVED' : 'UNKNOWN'}</div></div>)}</div></ResourceSection></div>}
    {tab === 'health' && <div className="space-y-6"><ResourceSection title="Infrastructure health" eyebrow="AUTHORITATIVE READ MODEL"><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"><Metric label="Runtime" value={monitoringData?.state ?? monitoringData?.status ?? monitoringData?.health} tone={stateTone(monitoringData?.state ?? monitoringData?.status ?? monitoringData?.health)} /><Metric label="CPU" value={monitoringData?.cpu ?? monitoringData?.cpu_percent} /><Metric label="Memory" value={monitoringData?.memory ?? monitoringData?.memory_percent} /><Metric label="Latency" value={monitoringData?.latency_ms ?? monitoringData?.latencyMs} /></div></ResourceSection><JsonBlock title="Deep health evidence" data={healthData} /></div>}
    {tab === 'incidents' && <div className="space-y-6"><ResourceSection title="Incident posture" eyebrow="OPERATIONAL INTELLIGENCE"><div className="grid gap-3 sm:grid-cols-3"><Metric label="Active incidents" value={incidentCount} tone={incidentCount === null ? stateTone('UNKNOWN') : incidentCount > 0 ? stateTone('DEGRADED') : stateTone('HEALTHY')} /><Metric label="Causal authority" value="backend evidence only" /><Metric label="False causality" value="blocked" tone={stateTone('HEALTHY')} /></div></ResourceSection><JsonBlock title="Situation incident evidence" data={situationData?.incidents ?? situationData?.incident ?? situationData?.activeIncidents} /></div>}
    {tab === 'reconciliation' && <div className="space-y-4"><ResourceSection title="Reconciliation boundary" eyebrow="AUTHORITATIVE EXTERNAL TRUTH" description="Expected state is never treated as proof of actual external state. Uncertain or missing observations remain unresolved until authoritative evidence is available."><div className="grid gap-3 sm:grid-cols-3"><Metric label="Workspace scoped" value={workspaceId} /><Metric label="Observed queue rows" value={sourceAvailability.reconciliation ? outbox.length : null} /><Metric label="Uncertain" value={uncertain} tone={uncertain === null ? stateTone('UNKNOWN') : uncertain > 0 ? stateTone('REQUIRED') : stateTone('HEALTHY')} /></div><div className="mt-4 grid gap-2 sm:grid-cols-[minmax(0,1fr)_180px]"><input value={outboxQuery} onChange={e => setOutboxQuery(e.target.value)} placeholder="Search ID, action, provider, decision…" aria-label="Search outbox evidence" className="h-11 min-w-0 rounded-xl border border-white/10 bg-black/20 px-3 text-xs text-white outline-none focus:border-cyan-300/30" /><select value={outboxStatus} onChange={e => setOutboxStatus(e.target.value)} aria-label="Filter outbox status" className="h-11 rounded-xl border border-white/10 bg-slate-950 px-3 text-xs text-white outline-none focus:border-cyan-300/30"><option value="all">All statuses</option><option value="pending">Pending</option><option value="processing">Processing</option><option value="succeeded">Succeeded</option><option value="failed">Failed</option><option value="uncertain">Uncertain</option><option value="reconciliation">Reconciliation</option></select></div><div className="mt-3 space-y-2">{normalizedOutboxRows.slice(0, 50).map((row: any, i: number) => { const itemId = String(row?.item_id ?? row?.id ?? row?.outbox_id ?? ''); return <button type="button" onClick={() => void inspectOutboxItem(itemId)} key={itemId || i} className={`w-full rounded-xl border p-3 text-left transition-colors ${selectedOutboxId === itemId ? 'border-cyan-300/25 bg-cyan-300/[.04]' : 'border-white/8 bg-black/15 hover:bg-white/[.03]'}`}><div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_130px]"><div className="break-all font-mono text-xs text-slate-300">{value(itemId || null)}</div><div className="text-xs text-slate-400">{value(row?.action ?? row?.command_id)} · {value(row?.provider ?? row?.connector)}</div><div className={`text-xs ${stateTone(row?.status ?? row?.state)}`}>{value(row?.status ?? row?.state ?? row?.phase)}</div></div></button> })}{!outbox.length && <div className="rounded-xl border border-white/8 p-5 text-center text-xs text-slate-600">{!workspaceId ? 'Select a workspace to inspect reconciliation records.' : sourceAvailability.reconciliation ? 'No reconciliation rows were returned by the backend for this workspace.' : 'Reconciliation source unavailable; queue state remains UNKNOWN.'}</div>}{outbox.length > 0 && !normalizedOutboxRows.length && <div className="rounded-xl border border-white/8 p-5 text-center text-xs text-slate-600">No observed rows match these filters.</div>}</div></ResourceSection>{selectedOutboxId && <ResourceSection title={`Outbox item · ${selectedOutboxId}`} eyebrow="AUTHORITATIVE ITEM DETAIL" description="Detail is fetched from the workspace-scoped backend endpoint. Inspecting a record does not retry or mutate execution.">{outboxDetailLoading ? <div className="text-xs text-slate-500">Loading authoritative outbox detail…</div> : outboxDetailError ? <div className="rounded-xl border border-amber-400/15 bg-amber-400/5 p-3 text-xs text-amber-200">{outboxDetailError}</div> : selectedOutboxDetail ? <StructuredRecord value={selectedOutboxDetail}/> : <div className="text-xs text-slate-600">No detail has been returned.</div>}</ResourceSection>}</div>}
    {tab === 'recovery' && <div className="space-y-6"><ResourceSection title="Failure and recovery evidence" eyebrow="RESILIENCE"><div className="grid gap-3 sm:grid-cols-3"><Metric label="Runs observed" value={sourceAvailability.recovery ? failureRuns.length : null} /><Metric label="Active recovery" value={activeRecovery} tone={activeRecovery === null ? stateTone('UNKNOWN') : activeRecovery > 0 ? stateTone('RECOVERY') : stateTone('HEALTHY')} /><Metric label="Verified" value={sourceAvailability.recovery ? failureRuns.filter((r:any) => String(r?.status).toUpperCase() === 'VERIFIED').length : null} tone={stateTone('VERIFIED')} /></div></ResourceSection><JsonBlock title="Recovery run evidence" data={failureRuns.slice(0, 10)} /></div>}
    {tab === 'evidence' && <div className="space-y-6"><ResourceSection title="Operational evidence chain" eyebrow="EVIDENCE"><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"><Metric label="Situation" value={situation ? 'OBSERVED' : 'UNKNOWN'} /><Metric label="Monitoring" value={monitoring ? 'OBSERVED' : 'UNKNOWN'} /><Metric label="Deep health" value={deepHealth ? 'OBSERVED' : 'UNKNOWN'} /><Metric label="Recovery" value={failure ? 'OBSERVED' : 'UNKNOWN'} /></div></ResourceSection><JsonBlock title="Canonical situation evidence" data={situationData} /></div>}
    {tab === 'certification' && <ResourceSection title="Reliability resource certification" eyebrow="CERTIFICATION"><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"><Metric label="Phase 9 model" value="INTEGRATED" tone={stateTone('HEALTHY')} /><Metric label="Execution authority" value="NONE" tone={stateTone('HEALTHY')} /><Metric label="Causation" value="EVIDENCE-BASED" /><Metric label="Truth rule" value="missing ≠ healthy" tone={stateTone('HEALTHY')} /></div><div className="mt-4 rounded-2xl border border-cyan-400/15 bg-cyan-400/[.025] p-4 text-xs leading-6 text-slate-400"><ShieldCheck className="mr-2 inline h-4 w-4 text-cyan-300" />The reliability surface synthesizes observations from the backend. It cannot grant certification, change authorization, execute recovery, or convert an unavailable source into a healthy state.</div></ResourceSection>}
  </ResourceShell>;
}
