import { useEffect, useMemo, useState } from 'react';
import {
  Activity, AlertTriangle, ArrowUpRight, CheckCircle2, CircleDashed,
  Command, Database, GitBranch, Network, RefreshCw, ShieldCheck,
  TriangleAlert, Workflow, XCircle, Zap, Radio, Clock3, Layers3,
} from 'lucide-react';
import { PageContainer } from '../../components/layout/PageContainer';
import { Button } from '../../components/ui/Button';
import { AwaitingTelemetry } from '../../components/ui/AwaitingTelemetry';
import { OperatorStatePanel, OperatorStatus, type OperatorStateTone } from '../../components/ui/OperatorState';
import { useBackendQuery } from '../../hooks/useBackendQuery';
import { api } from '../../lib/apiClient';
import type { CommandCenterSituation, CommandCenterSource } from '../../lib/commandCenter';
import { useStore } from '../../store/useStore';
import { useInvestigationWorkspaceStore } from '../../store/useInvestigationWorkspaceStore';
import { cn } from '../../lib/utils';
import { formatAge } from '../../lib/observability';
import { GovernedActionDesk } from '../../components/system/GovernedActionDesk';
import { BackendContractCoverage } from '../../components/system/BackendContractCoverage';
import { GovernanceCockpit } from '../../components/system/GovernanceCockpit';
import { OperatorPriorityBand } from './OperatorPriorityBand';
import { MissionTimeline, type MissionTimelineEvent } from '../../components/mission/MissionTimeline';
import { DirectorMissionContextView } from '../../components/mission/DirectorMissionContextView';
import { MissionSituationBrief } from '../../components/mission/MissionSituationBrief';
import { buildMissionContext } from '../../lib/missionContext';

const CRITICAL = new Set(['systemHealth', 'deepHealth', 'status', 'topology', 'organismVitals']);

function source<T = unknown>(situation: CommandCenterSituation | undefined, key: string): CommandCenterSource<T> | null {
  return (situation?.sources?.[key] as CommandCenterSource<T> | undefined) ?? null;
}

function objectData(sourceItem: CommandCenterSource | null): Record<string, unknown> {
  return sourceItem?.data && typeof sourceItem.data === 'object' && !Array.isArray(sourceItem.data)
    ? sourceItem.data as Record<string, unknown>
    : {};
}

function num(...values: unknown[]): number | null {
  for (const value of values) {
    if (typeof value === 'number' && Number.isFinite(value)) return value;
    if (typeof value === 'string' && value.trim() && Number.isFinite(Number(value))) return Number(value);
  }
  return null;
}

function StatusMark({ ok, critical }: { ok: boolean; critical?: boolean }) {
  if (ok) return <CheckCircle2 className="h-4 w-4 text-emerald-300" />;
  if (critical) return <XCircle className="h-4 w-4 text-rose-300" />;
  return <CircleDashed className="h-4 w-4 text-amber-300" />;
}

function EvidenceCard({ label, value, detail, icon: Icon, tone = 'neutral', onClick }: {
  label: string; value: string; detail: string; icon: typeof Activity; tone?: 'good' | 'warn' | 'bad' | 'neutral'; onClick?: () => void;
}) {
  return <div className={cn('mc-evidence', `mc-${tone}`, onClick && 'cursor-pointer')} role={onClick ? 'button' : undefined} tabIndex={onClick ? 0 : undefined} onClick={onClick} onKeyDown={onClick ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClick(); } } : undefined}>
    <div className="flex items-center justify-between gap-3"><span className="mc-label">{label}</span><Icon className="h-4 w-4 opacity-70" /></div>
    <div className="mt-3 mc-value">{value}</div>
    <div className="mt-1 mc-detail">{detail}</div>
  </div>;
}

function SourceRow({ name, item }: { name: string; item: CommandCenterSource | null }) {
  const ok = Boolean(item?.ok);
  return <div className="mc-source-row">
    <StatusMark ok={ok} critical={CRITICAL.has(name)} />
    <div className="min-w-0 flex-1"><div className="mc-source-name">{name}</div><div className="mc-source-path">{item?.path ?? 'not reported'}</div></div>
    <div className="text-right"><div className="mc-source-status">{item ? (ok ? 'OBSERVED' : item.state || 'FAILED') : 'UNKNOWN'}</div><div className="mc-source-latency">{typeof item?.latencyMs === 'number' ? `${item.latencyMs} ms` : '—'}</div></div>
  </div>;
}


function arrayData(sourceItem: CommandCenterSource | null, keys: string[]): unknown[] {
  const data = sourceItem?.data;
  if (!data || typeof data !== 'object' || Array.isArray(data)) return [];
  const record = data as Record<string, unknown>;
  for (const key of keys) if (Array.isArray(record[key])) return record[key] as unknown[];
  return [];
}

function text(data: Record<string, unknown>, ...keys: string[]): string | null {
  for (const key of keys) {
    const value = data[key];
    if (typeof value === 'string' && value.trim()) return value;
  }
  return null;
}

function Sparkline({ values }: { values: number[] }) {
  if (values.length < 2) return <div className="mc-spark-empty">COLLECTING OBSERVED SAMPLES</div>;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const points = values.map((v, i) => `${(i / (values.length - 1)) * 100},${100 - ((v - min) / range) * 86 - 7}`).join(' ');
  return <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="mc-spark" aria-label="Observed metric history">
    <polyline points={points} fill="none" stroke="currentColor" strokeWidth="2.2" vectorEffect="non-scaling-stroke" />
  </svg>;
}

function DynamicTopology({ item, onNodeClick }: { item: CommandCenterSource | null; onNodeClick?: (node: { id: string; label: string; state: string }) => void }) {
  const data = objectData(item);
  const rawNodes = arrayData(item, ['nodes', 'services', 'components']);
  const rawEdges = arrayData(item, ['edges', 'links', 'dependencies']);
  const nodes = rawNodes.map((node, index) => {
    if (typeof node === 'string') return { id: node, label: node, state: 'UNKNOWN' };
    if (!node || typeof node !== 'object') return { id: String(index), label: `NODE ${index + 1}`, state: 'UNKNOWN' };
    const n = node as Record<string, unknown>;
    return { id: String(n.id ?? n.name ?? index), label: String(n.name ?? n.label ?? n.id ?? `NODE ${index + 1}`), state: String(n.status ?? n.state ?? 'UNKNOWN').toUpperCase() };
  });
  const edges = rawEdges.map((edge) => typeof edge === 'object' && edge ? edge as Record<string, unknown> : null).filter(Boolean) as Record<string, unknown>[];
  if (!nodes.length && !edges.length) {
    return <AwaitingTelemetry label="Topology schema not reported" detail={item?.path ? `${item.path} responded without nodes/edges.` : 'The backend did not provide an authoritative topology graph.'} />;
  }
  return <div className="mc-topology-live">
    <div className="mc-topology-meta"><span><Layers3 className="h-3.5 w-3.5" /> {nodes.length} observed nodes</span><span><GitBranch className="h-3.5 w-3.5" /> {edges.length} observed links</span><span>SOURCE {item?.path ?? '—'}</span></div>
    <div className="mc-node-grid">
      {nodes.slice(0, 12).map((node) => <div key={node.id} className={cn('mc-node mc-node-live', onNodeClick && 'cursor-pointer')} onClick={() => onNodeClick?.(node)} role={onNodeClick ? 'button' : undefined} tabIndex={onNodeClick ? 0 : undefined} onKeyDown={onNodeClick ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onNodeClick(node); } } : undefined}><span className="mc-node-dot" />{node.label}<small>{node.state}</small></div>)}
    </div>
    {edges.length > 0 && <div className="mc-edge-list">{edges.slice(0, 8).map((edge, i) => <span key={i}>{String(edge.source ?? edge.from ?? '—')} <b>→</b> {String(edge.target ?? edge.to ?? '—')}</span>)}</div>}
    {nodes.length > 12 && <div className="mc-mini-note">Showing first 12 observed topology nodes; the backend reported {nodes.length}.</div>}
    {!edges.length && <div className="mc-mini-note">Node inventory is authoritative; dependency edges were not reported.</div>}
  </div>;
}

function ObservedEvents({ item, onEventClick }: { item: CommandCenterSource | null; onEventClick?: (event: Record<string, unknown>) => void }) {
  const events = arrayData(item, ['events', 'items', 'records', 'recent']);
  if (!events.length) return <AwaitingTelemetry label="No event records reported" detail={item?.path ? `${item.path} returned no recent event array.` : 'Recent event evidence is unavailable.'} />;
  return <div className="mc-event-list">{events.slice(0, 8).map((event, i) => {
    const e = event && typeof event === 'object' ? event as Record<string, unknown> : { value: event };
    const kind = text(e, 'type', 'event_type', 'event_name', 'name', 'kind') ?? 'EVENT';
    const at = text(e, 'timestamp', 'created_at', 'observedAt', 'occurredAt');
    const message = text(e, 'summary', 'message', 'description');
    return <div className={cn('mc-event', onEventClick && 'cursor-pointer')} key={String(e.id ?? e.event_id ?? `${kind}-${i}`)} onClick={() => onEventClick?.(e)} role={onEventClick ? 'button' : undefined} tabIndex={onEventClick ? 0 : undefined} onKeyDown={onEventClick ? (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); onEventClick(e); } } : undefined}><span className="mc-event-time">{at ? formatAge(at) : 'TIME UNKNOWN'}</span><div><b>{kind}</b><small>{message ?? 'SUMMARY UNAVAILABLE — backend event record contains no summary or message field.'}</small></div></div>;
  })}</div>;
}

export function DashboardPage() {
  const isAuthenticated = useStore(s => s.isAuthenticated);
  const setCommandPaletteOpen = useStore(s => s.setCommandPaletteOpen);
  const setCurrentPage = useStore(s => s.setCurrentPage);
  const authority = useStore(s => s.authorityState);
  const openInvestigation = useInvestigationWorkspaceStore(s => s.openInvestigation);
  const query = useBackendQuery<CommandCenterSituation>(
    ['command-center', 'situation'],
    () => api.getCommandCenterSituation() as Promise<CommandCenterSituation>,
    { refetchInterval: 10_000 }
  );
  const directorTasksQuery = useBackendQuery<any>(
    ['director', 'mission-tasks'],
    () => api.getDirectorTasks(),
    { refetchInterval: 20_000, retry: 0 }
  );
  const missionsQuery = useBackendQuery<any>(
    ['director', 'mission-index'],
    () => api.getDirectorMissions(100, 0),
    { refetchInterval: 20_000, retry: 0 }
  );
  const missionGraphQuery = useBackendQuery<any>(
    ['director', 'mission-graph'],
    () => api.getDirectorMissionGraph(),
    { refetchInterval: 20_000, retry: 0 }
  );

  const situation = query.data;
  const [observedHistory, setObservedHistory] = useState<Array<{ at: string; cpu: number | null; memory: number | null }>>([]);
  const system = objectData(source(situation, 'systemHealth'));
  const vitals = objectData(source(situation, 'organismVitals'));
  const resources = objectData(source(situation, 'metricsResources'));
  const workflows = objectData(source(situation, 'workflow'));
  const integrations = objectData(source(situation, 'integrations'));
  const successful = situation?.summary.successful ?? 0;
  const total = situation?.summary.sourceCount ?? 0;
  const failureCount = situation?.summary.failed ?? 0;
  const criticalFailures = situation?.summary.criticalFailures ?? [];

  const cpu = num(resources.cpu_percent, resources.cpuPercent, vitals.cpu_percent);
  const memory = num(resources.memory_percent, resources.memoryPercent, vitals.memory_percent);
  const workflowCount = num(workflows.active, workflows.active_count, workflows.running, workflows.running_count);
  const integrationCount = num(integrations.connected, integrations.connected_count, integrations.healthy);
  const systemState = String(system.status ?? system.state ?? situation?.state ?? 'UNKNOWN').toUpperCase();
  const posture = authority?.operationalPosture ?? 'UNKNOWN';
  const commandAuthority = authority?.commandAuthority ?? 'UNAUTHORIZED';
  const snapshotAgeSeconds = situation?.generatedAt ? Math.max(0, Math.floor((Date.now() - Date.parse(situation.generatedAt)) / 1000)) : null;
  const snapshotFreshness = snapshotAgeSeconds === null || !Number.isFinite(snapshotAgeSeconds)
    ? 'UNKNOWN'
    : snapshotAgeSeconds <= 20 ? 'FRESH' : snapshotAgeSeconds <= 60 ? 'AGING' : 'STALE';
  const situationState = String(situation?.state ?? 'UNKNOWN').toUpperCase();
  const situationTone: OperatorStateTone = situationState === 'LIVE'
    ? 'live'
    : situationState === 'HEALTHY'
      ? 'healthy'
      : situationState === 'STALE'
        ? 'stale'
        : situationState === 'DEGRADED'
          ? 'degraded'
          : 'unknown';

  useEffect(() => {
    if (!situation?.generatedAt) return;
    const next = { at: situation.generatedAt, cpu, memory };
    setObservedHistory((previous) => {
      const withoutDuplicate = previous.filter((sample) => sample.at !== next.at);
      return [...withoutDuplicate, next].slice(-60);
    });
  }, [situation?.generatedAt, cpu, memory]);

  const cpuHistory = observedHistory.flatMap((sample) => sample.cpu == null ? [] : [sample.cpu]);
  const memoryHistory = observedHistory.flatMap((sample) => sample.memory == null ? [] : [sample.memory]);

  const sourceRows = useMemo(() => [
    ['systemHealth', source(situation, 'systemHealth')], ['deepHealth', source(situation, 'deepHealth')],
    ['status', source(situation, 'status')], ['topology', source(situation, 'topology')],
    ['organismVitals', source(situation, 'organismVitals')], ['metabolism', source(situation, 'metabolism')],
    ['guardian', source(situation, 'guardian')], ['circulation', source(situation, 'circulation')], ['businessAutomation', source(situation, 'businessAutomation')],
  ] as Array<[string, CommandCenterSource | null]>, [situation]);

  const investigateSource = (name: string, item: CommandCenterSource | null) => {
    if (!item) return;
    openInvestigation({ kind: 'subsystem', id: name, label: name.replace(/([A-Z])/g, ' $1').trim(), evidence: { source: item.path, state: item.state, status: item.status, latencyMs: item.latencyMs, summary: item.ok ? 'Backend source responded and is available for investigation.' : (item.error ?? 'Backend source reported a failure.'), observedAt: situation?.generatedAt, facts: [['workspace', situation?.workspaceId ?? 'UNKNOWN'], ['source key', name]].map(([label, value]) => ({ label, value })) } });
  };
  const refresh = () => {
    void query.refetch();
    void directorTasksQuery.refetch();
    void missionsQuery.refetch();
    void missionGraphQuery.refetch();
  };

  const missionContext = useMemo(() => buildMissionContext({
    situation,
    situationLoading: query.isLoading,
    situationError: query.isError ? (query.error?.message ?? 'Command-center situation unavailable') : null,
    directorTasks: directorTasksQuery.data,
    directorTasksLoading: directorTasksQuery.isLoading,
    directorTasksError: directorTasksQuery.isError ? (directorTasksQuery.error?.message ?? 'Director task feed unavailable') : null,
    missions: missionsQuery.data,
    missionsLoading: missionsQuery.isLoading,
    missionsError: missionsQuery.isError ? (missionsQuery.error?.message ?? 'Mission index unavailable') : null,
    missionGraph: missionGraphQuery.data,
    missionGraphLoading: missionGraphQuery.isLoading,
    missionGraphError: missionGraphQuery.isError ? (missionGraphQuery.error?.message ?? 'Mission graph unavailable') : null,
  }), [
    situation,
    query.isLoading,
    query.isError,
    query.error,
    directorTasksQuery.data,
    directorTasksQuery.isLoading,
    directorTasksQuery.isError,
    directorTasksQuery.error,
    missionsQuery.data,
    missionsQuery.isLoading,
    missionsQuery.isError,
    missionsQuery.error,
    missionGraphQuery.data,
    missionGraphQuery.isLoading,
    missionGraphQuery.isError,
    missionGraphQuery.error,
  ]);

  const inspectTimelineEvent = (event: MissionTimelineEvent) => openInvestigation({
    kind: 'subsystem',
    id: event.id,
    label: event.title,
    eventId: event.origin === 'SITUATION' ? event.id : undefined,
    commandId: event.commandId,
    transactionId: event.transactionId,
    correlationId: event.correlationId,
    evidence: {
      source: event.sourcePath ?? event.origin,
      state: event.status ?? undefined,
      observedAt: event.at ?? situation?.generatedAt,
      summary: event.detail ?? event.title,
      facts: Object.entries(event.evidence)
        .filter(([, value]) => ['string', 'number', 'boolean'].includes(typeof value))
        .slice(0, 8)
        .map(([label, value]) => ({ label, value: String(value) })),
    },
  });

  if (!isAuthenticated) return <PageContainer><OperatorStatePanel state="blocked" title="Authentication required" detail="Command Center telemetry is unavailable until an authenticated owner/operator session is established." /></PageContainer>;

  return <PageContainer>
    <div className="mc-page">
      <header className="mc-hero">
        <div>
          <div className="mc-eyebrow">KDO / MISSION CONTROL / AUTHORITATIVE SITUATION</div>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <h1 className="mc-title">Command Center</h1>
            <OperatorStatus state={situationTone} label={situationState} />
            <span className="mc-chip">{situation?.schema ?? 'CommandCenterSituation/v2'}</span>
          </div>
          <p className="mc-subtitle">One operational picture. Real backend evidence only. Authority and organism posture are deliberately independent.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={refresh} leftIcon={<RefreshCw className="h-3.5 w-3.5" />}>Refresh</Button>
          <Button variant="cyber" size="sm" onClick={() => setCommandPaletteOpen(true)} leftIcon={<Command className="h-3.5 w-3.5" />}>Command</Button>
        </div>
      </header>

      <OperatorPriorityBand situation={situation} onNavigate={setCurrentPage} />

      <MissionSituationBrief context={missionContext} onOpenDirector={() => setCurrentPage('director')} />

      <section className="grid grid-cols-1 gap-4 xl:grid-cols-[1.45fr_.55fr]">
        <MissionTimeline context={missionContext} onInspect={inspectTimelineEvent} />
        <DirectorMissionContextView context={missionContext} onOpenDirector={() => setCurrentPage('director')} />
      </section>

      <GovernedActionDesk />
      <GovernanceCockpit />
      <BackendContractCoverage />

      <section className="mc-authority">
        <div><span className="mc-label">COMMAND AUTHORITY</span><strong>{commandAuthority}</strong><small>Owner/workspace authorization — not health verification</small></div>
        <div><span className="mc-label">OPERATIONAL POSTURE</span><strong>{posture}</strong><small>Current organism condition, independently observed</small></div>
        <div><span className="mc-label">EVIDENCE</span><strong>{total ? `${successful}/${total}` : '—'}</strong><small>{failureCount ? `${failureCount} sources failed` : 'authoritative sources reported'}</small></div>
        <div className={`mc-snapshot-freshness mc-freshness-${snapshotFreshness.toLowerCase()}`}><span className="mc-label">SNAPSHOT FRESHNESS</span><strong>{snapshotFreshness}</strong><small>{situation?.generatedAt ? `${formatAge(situation.generatedAt)} · ${snapshotAgeSeconds !== null && Number.isFinite(snapshotAgeSeconds) ? `${snapshotAgeSeconds}s old` : 'timestamp unparseable'}` : 'generation timestamp unavailable'}</small></div>
      </section>

      {criticalFailures.length > 0 && <div className="mc-alert"><TriangleAlert className="h-4 w-4" /><div><b>Critical evidence gap</b><span>{criticalFailures.join(', ')}</span></div></div>}

      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        <EvidenceCard label="SYSTEM STATE" value={systemState} detail={source(situation, 'systemHealth')?.ok ? 'backend observed · click to inspect' : 'not confirmed'} icon={Activity} tone={systemState === 'HEALTHY' || systemState === 'OPERATIONAL' ? 'good' : systemState === 'UNKNOWN' ? 'neutral' : 'warn'} onClick={() => investigateSource('systemHealth', source(situation, 'systemHealth'))} />
        <EvidenceCard label="CPU" value={cpu === null ? '—' : `${cpu.toFixed(1)}%`} detail={cpu === null ? 'backend telemetry required' : 'observed resource telemetry · click to inspect'} icon={Zap} tone={cpu === null ? 'neutral' : 'good'} onClick={() => investigateSource('metricsResources', source(situation, 'metricsResources'))} />
        <EvidenceCard label="MEMORY" value={memory === null ? '—' : `${memory.toFixed(1)}%`} detail={memory === null ? 'backend telemetry required' : 'observed resource telemetry · click to inspect'} icon={Database} tone={memory === null ? 'neutral' : 'good'} onClick={() => investigateSource('metricsResources', source(situation, 'metricsResources'))} />
        <EvidenceCard label="ACTIVE WORKFLOWS" value={workflowCount === null ? '—' : workflowCount.toLocaleString()} detail={workflowCount === null ? 'backend workflow evidence required' : 'backend-reported activity · click to inspect'} icon={Workflow} tone={workflowCount === null ? 'neutral' : 'good'} onClick={() => investigateSource('workflow', source(situation, 'workflow'))} />
        <EvidenceCard label="BUSINESS AUTOMATIONS" value={source(situation, 'businessAutomation')?.ok ? String(((source(situation, 'businessAutomation')?.data as Record<string, unknown> | null)?.rules as unknown[] | undefined)?.length ?? 0) : '—'} detail={source(situation, 'businessAutomation')?.ok ? 'workspace rules observed · click to inspect' : 'business automation evidence unavailable'} icon={Workflow} tone={source(situation, 'businessAutomation')?.ok ? 'good' : 'neutral'} onClick={() => investigateSource('businessAutomation', source(situation, 'businessAutomation'))} />
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-[1.25fr_.75fr] gap-4">
        <section className="mc-panel">
          <div className="mc-panel-head"><div><span className="mc-label">SYSTEM GRAPH</span><h2>Operational topology</h2><span className="mc-evidence-key">AUTHORITATIVE GRAPH</span></div><Network className="h-5 w-5 text-cyan-300" /></div>
          {source(situation, 'topology')?.ok ? <DynamicTopology item={source(situation, 'topology')} onNodeClick={(node) => openInvestigation({ kind: 'subsystem', id: node.id, label: node.label, evidence: { source: source(situation, 'topology')?.path, state: node.state, status: source(situation, 'topology')?.status, latencyMs: source(situation, 'topology')?.latencyMs, observedAt: situation?.generatedAt, summary: 'Topology node observed in the authoritative backend graph.', facts: [{ label: 'node id', value: node.id }, { label: 'node state', value: node.state }] } })} /> : <AwaitingTelemetry label="Topology evidence unavailable" detail={source(situation, 'topology')?.error ?? 'The backend did not provide an authoritative topology snapshot.'} />}
        </section>

        <section className="mc-panel">
          <div className="mc-panel-head"><div><span className="mc-label">INTEGRATION SURFACE</span><h2>External connectivity</h2><span className="mc-evidence-key">OBSERVED ONLY</span></div><ArrowUpRight className="h-5 w-5 text-cyan-300" /></div>
          <div className="space-y-3">
            <EvidenceCard label="CONNECTED" value={integrationCount === null ? '—' : integrationCount.toLocaleString()} detail={integrationCount === null ? 'backend evidence required' : 'reported by integrations service'} icon={Network} tone={integrationCount === null ? 'neutral' : 'good'} />
            <div className="mc-mini-note"><ShieldCheck className="h-4 w-4" /><span>External side effects remain governed by KCPG authority, policy, leases and verification.</span></div>
          </div>
        </section>
      </div>

      <section className="grid grid-cols-1 xl:grid-cols-[1.15fr_.85fr] gap-4">
        <section className="mc-panel">
          <div className="mc-panel-head"><div><span className="mc-label">OBSERVED HISTORY</span><h2>Capacity signal</h2></div><Activity className="h-5 w-5 text-cyan-300" /></div>
          <div className="mc-history-grid">
            <div className="mc-history-card"><div><span>CPU</span><b>{cpu === null ? '—' : `${cpu.toFixed(1)}%`}</b></div><Sparkline values={cpuHistory} /><small>{cpuHistory.length} observed samples · session-local history</small></div>
            <div className="mc-history-card"><div><span>MEMORY</span><b>{memory === null ? '—' : `${memory.toFixed(1)}%`}</b></div><Sparkline values={memoryHistory} /><small>{memoryHistory.length} observed samples · session-local history</small></div>
          </div>
          <div className="mc-mini-note"><Clock3 className="h-4 w-4" /><span>This history is session-local and derived only from successful authoritative situation snapshots. It is not backfilled or simulated.</span></div>
        </section>
        <section className="mc-panel">
          <div className="mc-panel-head"><div><span className="mc-label">RECENT EVENTS</span><h2>Observed execution signals</h2></div><Radio className="h-5 w-5 text-cyan-300" /></div>
          <ObservedEvents item={source(situation, 'events')} onEventClick={(event) => { const id = String(event.id ?? event.event_id ?? event.type ?? 'event'); const kind = text(event, 'type', 'event_type', 'name', 'kind') ?? 'EVENT'; openInvestigation({ kind: 'subsystem', id, label: kind, eventId: text(event, 'id', 'event_id') ?? undefined, decisionId: text(event, 'decisionId', 'decision_id') ?? undefined, commandId: text(event, 'commandId', 'command_id') ?? undefined, transactionId: text(event, 'transactionId', 'transaction_id') ?? undefined, correlationId: text(event, 'correlationId', 'correlation_id') ?? undefined, evidence: { source: source(situation, 'events')?.path, state: source(situation, 'events')?.state, status: source(situation, 'events')?.status, latencyMs: source(situation, 'events')?.latencyMs, observedAt: text(event, 'timestamp', 'created_at', 'observedAt', 'occurredAt') ?? situation?.generatedAt, summary: text(event, 'message', 'description', 'summary') ?? 'Observed event payload supplied by the backend.', facts: Object.entries(event).filter(([, value]) => ['string','number','boolean'].includes(typeof value)).slice(0, 8).map(([label, value]) => ({ label, value: String(value) })) } }); }} />
        </section>
      </section>

      <section className="mc-panel">
        <div className="mc-panel-head"><div><span className="mc-label">EVIDENCE MATRIX</span><h2>What the backend actually told us</h2></div><AlertTriangle className="h-5 w-5 text-amber-300" /></div>
        <div className="mc-source-grid">{sourceRows.map(([name, item]) => <div key={name} onClick={() => investigateSource(name, item)} role={item ? 'button' : undefined} tabIndex={item ? 0 : undefined} onKeyDown={item ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); investigateSource(name, item); } } : undefined} className={item ? 'cursor-pointer' : undefined}><SourceRow name={name} item={item} /></div>)}</div>
        {query.isFetching && <div className="mc-fetching"><RefreshCw className="h-3.5 w-3.5 animate-spin" /> refreshing authoritative situation…</div>}
      </section>

      <footer className="mc-footer"><span><CircleDashed className="h-3.5 w-3.5" /> Unknown is a valid state.</span><span><CheckCircle2 className="h-3.5 w-3.5" /> HTTP success is not execution verification.</span><span><ShieldCheck className="h-3.5 w-3.5" /> Authority is independent of organism health.</span></footer>
    </div>
  </PageContainer>;
}
