import { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Activity, AlertTriangle, ArrowUpRight, CheckCircle2, CircleDashed,
  Command, Database, Network, RefreshCw, ShieldCheck,
  TriangleAlert, Workflow, XCircle, Zap, Radio, Clock3,
} from 'lucide-react';
import { PageContainer } from '../../components/layout/PageContainer';
import { Button } from '../../components/ui/Button';
import { AwaitingTelemetry } from '../../components/ui/AwaitingTelemetry';
import { OperatorStatePanel, OperatorStatus, type OperatorStateTone } from '../../components/ui/OperatorState';
import {
  AnimatedReadout,
  PrecisionSparkline,
  TactileSurface,
  TelemetryGaugeRing,
} from '../../components/ui/CommandPrimitives';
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
import { OperationalAttentionSurface } from '../../components/operations/OperationalAttentionSurface';
import { MissionTimeline, type MissionTimelineEvent } from '../../components/mission/MissionTimeline';
import { DirectorMissionContextView } from '../../components/mission/DirectorMissionContextView';
import { InteractiveTopology } from './InteractiveTopology';
import { buildMissionContext } from '../../lib/missionContext';

const CRITICAL = new Set(['systemHealth', 'deepHealth', 'status', 'topology', 'organismVitals']);
type CockpitLens = 'all' | 'attention' | 'telemetry' | 'governance';

const LENS_TABS: Array<{ id: CockpitLens; label: string }> = [
  { id: 'all', label: 'All Deck' },
  { id: 'attention', label: 'Attention & Missions' },
  { id: 'telemetry', label: 'Telemetry & Topology' },
  { id: 'governance', label: 'Governance & Matrix' },
];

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

function EvidenceCard({
  label,
  value,
  numericValue,
  unit,
  gaugePercent,
  detail,
  icon: Icon,
  tone = 'neutral',
  onClick,
}: {
  label: string;
  value: string;
  numericValue?: number | null;
  unit?: string;
  gaugePercent?: number | null;
  detail: string;
  icon: typeof Activity;
  tone?: 'good' | 'warn' | 'bad' | 'neutral';
  onClick?: () => void;
}) {
  const gaugeTone = tone === 'good' ? 'emerald' : tone === 'warn' ? 'amber' : tone === 'bad' ? 'rose' : 'neutral';
  return (
    <TactileSurface className={cn('mc-evidence', `mc-${tone}`, onClick && 'cursor-pointer')}>
      <div
        role={onClick ? 'button' : undefined}
        tabIndex={onClick ? 0 : undefined}
        onClick={onClick}
        onKeyDown={onClick ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClick(); } } : undefined}
        className="flex h-full flex-col justify-between outline-none"
      >
        <div className="flex items-center justify-between gap-3">
          <span className="mc-label">{label}</span>
          <Icon className="h-4 w-4 opacity-70" />
        </div>
        <div className="mt-3 flex items-center justify-between gap-3">
          <div className="mc-value">
            {numericValue !== undefined ? (
              <AnimatedReadout
                value={numericValue}
                decimals={unit === '%' ? 1 : 0}
                suffix={unit ?? ''}
              />
            ) : (
              value
            )}
          </div>
          {gaugePercent !== undefined && (
            <TelemetryGaugeRing
              value={gaugePercent}
              size={38}
              strokeWidth={3}
              tone={gaugeTone}
              label={label}
            />
          )}
        </div>
        <div className="mt-1.5 mc-detail">{detail}</div>
      </div>
    </TactileSurface>
  );
}

function SourceRow({ name, item, maxLatency }: { name: string; item: CommandCenterSource | null; maxLatency: number }) {
  const ok = Boolean(item?.ok);
  const latency = typeof item?.latencyMs === 'number' ? item.latencyMs : null;
  const barWidth = latency !== null && maxLatency > 0 ? Math.max(8, Math.min(100, (latency / maxLatency) * 100)) : 0;

  return (
    <div className="mc-source-row">
      <StatusMark ok={ok} critical={CRITICAL.has(name)} />
      <div className="min-w-0 flex-1">
        <div className="mc-source-name">{name}</div>
        <div className="mc-source-path">{item?.path ?? 'not reported'}</div>
      </div>
      <div className="text-right min-w-[76px]">
        <div className="mc-source-status">{item ? (ok ? 'OBSERVED' : item.state || 'FAILED') : 'UNKNOWN'}</div>
        <div className="mc-source-latency">{latency !== null ? `${latency} ms` : '—'}</div>
        {latency !== null && (
          <div className="kdo-latency-track" aria-hidden="true">
            <span style={{ width: `${barWidth}%` }} className={ok ? 'is-ok' : 'is-warn'} />
          </div>
        )}
      </div>
    </div>
  );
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

function ObservedEvents({ item, onEventClick }: { item: CommandCenterSource | null; onEventClick?: (event: Record<string, unknown>) => void }) {
  const events = arrayData(item, ['events', 'items', 'records', 'recent']);
  if (!events.length) return <AwaitingTelemetry label="No event records reported" detail={item?.path ? `${item.path} returned no recent event array.` : 'Recent event evidence is unavailable.'} />;
  return (
    <div className="mc-event-list">
      {events.slice(0, 8).map((event, i) => {
        const e = event && typeof event === 'object' ? event as Record<string, unknown> : { value: event };
        const kind = text(e, 'type', 'event_type', 'event_name', 'name', 'kind') ?? 'EVENT';
        const at = text(e, 'timestamp', 'created_at', 'observedAt', 'occurredAt');
        const message = text(e, 'summary', 'message', 'description');
        return (
          <div
            className={cn('mc-event', onEventClick && 'cursor-pointer')}
            key={String(e.id ?? e.event_id ?? `${kind}-${i}`)}
            onClick={() => onEventClick?.(e)}
            role={onEventClick ? 'button' : undefined}
            tabIndex={onEventClick ? 0 : undefined}
            onKeyDown={onEventClick ? (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); onEventClick(e); } } : undefined}
          >
            <span className="mc-event-time">{at ? formatAge(at) : 'TIME UNKNOWN'}</span>
            <div>
              <b>{kind}</b>
              <small>{message ?? 'SUMMARY UNAVAILABLE — backend event record contains no summary or message field.'}</small>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function DashboardPage() {
  const isAuthenticated = useStore(s => s.isAuthenticated);
  const setCommandPaletteOpen = useStore(s => s.setCommandPaletteOpen);
  const setCurrentPage = useStore(s => s.setCurrentPage);
  const authority = useStore(s => s.authorityState);
  const openInvestigation = useInvestigationWorkspaceStore(s => s.openInvestigation);
  const [lens, setLens] = useState<CockpitLens>('all');
  const [sourceFilter, setSourceFilter] = useState<'all' | 'ok' | 'issues'>('all');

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
  const businessAutomationRules = source(situation, 'businessAutomation')?.ok
    ? (((source(situation, 'businessAutomation')?.data as Record<string, unknown> | null)?.rules as unknown[] | undefined)?.length ?? 0)
    : null;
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

  const maxSourceLatency = useMemo(
    () => Math.max(1, ...sourceRows.map(([, item]) => (typeof item?.latencyMs === 'number' ? item.latencyMs : 0))),
    [sourceRows],
  );

  const filteredSourceRows = useMemo(() => {
    if (sourceFilter === 'ok') return sourceRows.filter(([, item]) => Boolean(item?.ok));
    if (sourceFilter === 'issues') return sourceRows.filter(([, item]) => !item?.ok);
    return sourceRows;
  }, [sourceRows, sourceFilter]);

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

  const showAttention = lens === 'all' || lens === 'attention';
  const showTelemetry = lens === 'all' || lens === 'telemetry';
  const showGovernance = lens === 'all' || lens === 'governance';

  return <PageContainer>
    <div className="mc-page">
      <TactileSurface as="section" className="mc-hero">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="mc-eyebrow">KDO / MISSION CONTROL / AUTHORITATIVE SITUATION</div>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <h1 className="mc-title">Command Center</h1>
              <OperatorStatus state={situationTone} label={situationState} />
              <span className="mc-chip">{situation?.schema ?? 'CommandCenterSituation/v2'}</span>
            </div>
            <p className="mc-subtitle">One operational picture. Real backend evidence only. Authority and organism posture are deliberately independent.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" onClick={refresh} leftIcon={<RefreshCw className={cn('h-3.5 w-3.5', query.isFetching && 'animate-spin')} />}>Refresh</Button>
            <Button variant="cyber" size="sm" onClick={() => setCommandPaletteOpen(true)} leftIcon={<Command className="h-3.5 w-3.5" />}>Command</Button>
          </div>
        </div>

        <nav className="kdo-lens-bar mt-4" aria-label="Mission Control cockpit lenses">
          {LENS_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setLens(tab.id)}
              aria-pressed={lens === tab.id}
              className={cn('kdo-lens-tab', lens === tab.id && 'is-active')}
            >
              {lens === tab.id && (
                <motion.span
                  layoutId="kdo-mc-lens-pill"
                  className="kdo-lens-tab__pill"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                />
              )}
              <span className="relative z-10">{tab.label}</span>
            </button>
          ))}
        </nav>
      </TactileSurface>

      {showAttention && (
        <>
          <OperatorPriorityBand situation={situation} onNavigate={setCurrentPage} />
          <OperationalAttentionSurface situation={situation} />
          <section className="grid grid-cols-1 gap-4 xl:grid-cols-[1.45fr_.55fr]">
            <MissionTimeline context={missionContext} onInspect={inspectTimelineEvent} />
            <DirectorMissionContextView context={missionContext} onOpenDirector={() => setCurrentPage('director')} />
          </section>
        </>
      )}

      {showGovernance && (
        <>
          <GovernedActionDesk />
          <GovernanceCockpit />
          <BackendContractCoverage />
        </>
      )}

      <section className="mc-authority">
        <div><span className="mc-label">COMMAND AUTHORITY</span><strong>{commandAuthority}</strong><small>Owner/workspace authorization — not health verification</small></div>
        <div><span className="mc-label">OPERATIONAL POSTURE</span><strong>{posture}</strong><small>Current organism condition, independently observed</small></div>
        <div><span className="mc-label">EVIDENCE</span><strong>{total ? `${successful}/${total}` : '—'}</strong><small>{failureCount ? `${failureCount} sources failed` : 'authoritative sources reported'}</small></div>
        <div className={`mc-snapshot-freshness mc-freshness-${snapshotFreshness.toLowerCase()}`}><span className="mc-label">SNAPSHOT FRESHNESS</span><strong>{snapshotFreshness}</strong><small>{situation?.generatedAt ? `${formatAge(situation.generatedAt)} · ${snapshotAgeSeconds !== null && Number.isFinite(snapshotAgeSeconds) ? `${snapshotAgeSeconds}s old` : 'timestamp unparseable'}` : 'generation timestamp unavailable'}</small></div>
      </section>

      {criticalFailures.length > 0 && <div className="mc-alert"><TriangleAlert className="h-4 w-4" /><div><b>Critical evidence gap</b><span>{criticalFailures.join(', ')}</span></div></div>}

      {showTelemetry && (
        <>
          <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-3">
            <EvidenceCard label="SYSTEM STATE" value={systemState} detail={source(situation, 'systemHealth')?.ok ? 'backend observed · click to inspect' : 'not confirmed'} icon={Activity} tone={systemState === 'HEALTHY' || systemState === 'OPERATIONAL' ? 'good' : systemState === 'UNKNOWN' ? 'neutral' : 'warn'} onClick={() => investigateSource('systemHealth', source(situation, 'systemHealth'))} />
            <EvidenceCard label="CPU" value={cpu === null ? '—' : `${cpu.toFixed(1)}%`} numericValue={cpu} unit="%" gaugePercent={cpu} detail={cpu === null ? 'backend telemetry required' : 'observed resource telemetry · click to inspect'} icon={Zap} tone={cpu === null ? 'neutral' : cpu > 85 ? 'warn' : 'good'} onClick={() => investigateSource('metricsResources', source(situation, 'metricsResources'))} />
            <EvidenceCard label="MEMORY" value={memory === null ? '—' : `${memory.toFixed(1)}%`} numericValue={memory} unit="%" gaugePercent={memory} detail={memory === null ? 'backend telemetry required' : 'observed resource telemetry · click to inspect'} icon={Database} tone={memory === null ? 'neutral' : memory > 88 ? 'warn' : 'good'} onClick={() => investigateSource('metricsResources', source(situation, 'metricsResources'))} />
            <EvidenceCard label="ACTIVE WORKFLOWS" value={workflowCount === null ? '—' : workflowCount.toLocaleString()} numericValue={workflowCount} detail={workflowCount === null ? 'backend workflow evidence required' : 'backend-reported activity · click to inspect'} icon={Workflow} tone={workflowCount === null ? 'neutral' : 'good'} onClick={() => investigateSource('workflow', source(situation, 'workflow'))} />
            <EvidenceCard label="BUSINESS AUTOMATIONS" value={businessAutomationRules === null ? '—' : String(businessAutomationRules)} numericValue={businessAutomationRules} detail={source(situation, 'businessAutomation')?.ok ? 'workspace rules observed · click to inspect' : 'business automation evidence unavailable'} icon={Workflow} tone={source(situation, 'businessAutomation')?.ok ? 'good' : 'neutral'} onClick={() => investigateSource('businessAutomation', source(situation, 'businessAutomation'))} />
          </section>

          <div className="grid grid-cols-1 xl:grid-cols-[1.25fr_.75fr] gap-4">
            <TactileSurface as="section" className="mc-panel">
              <div className="mc-panel-head"><div><span className="mc-label">SYSTEM GRAPH</span><h2>Operational topology</h2><span className="mc-evidence-key">AUTHORITATIVE GRAPH</span></div><Network className="h-5 w-5 text-cyan-300" /></div>
              {source(situation, 'topology')?.ok ? <InteractiveTopology item={source(situation, 'topology')} onNodeClick={(node) => openInvestigation({ kind: 'subsystem', id: node.id, label: node.label, evidence: { source: source(situation, 'topology')?.path, state: node.state, status: source(situation, 'topology')?.status, latencyMs: source(situation, 'topology')?.latencyMs, observedAt: situation?.generatedAt, summary: 'Topology node observed in the authoritative backend graph.', facts: [{ label: 'node id', value: node.id }, { label: 'node state', value: node.state }] } })} /> : <AwaitingTelemetry label="Topology evidence unavailable" detail={source(situation, 'topology')?.error ?? 'The backend did not provide an authoritative topology snapshot.'} />}
            </TactileSurface>

            <TactileSurface as="section" className="mc-panel">
              <div className="mc-panel-head"><div><span className="mc-label">INTEGRATION SURFACE</span><h2>External connectivity</h2><span className="mc-evidence-key">OBSERVED ONLY</span></div><ArrowUpRight className="h-5 w-5 text-cyan-300" /></div>
              <div className="space-y-3 mt-3">
                <EvidenceCard label="CONNECTED" value={integrationCount === null ? '—' : integrationCount.toLocaleString()} numericValue={integrationCount} detail={integrationCount === null ? 'backend evidence required' : 'reported by integrations service'} icon={Network} tone={integrationCount === null ? 'neutral' : 'good'} />
                <div className="mc-mini-note"><ShieldCheck className="h-4 w-4" /><span>External side effects remain governed by KCPG authority, policy, leases and verification.</span></div>
              </div>
            </TactileSurface>
          </div>

          <section className="grid grid-cols-1 xl:grid-cols-[1.15fr_.85fr] gap-4">
            <TactileSurface as="section" className="mc-panel">
              <div className="mc-panel-head"><div><span className="mc-label">OBSERVED HISTORY</span><h2>Capacity signal</h2></div><Activity className="h-5 w-5 text-cyan-300" /></div>
              <div className="mc-history-grid">
                <div className="mc-history-card"><div><span>CPU</span><b>{cpu === null ? '—' : `${cpu.toFixed(1)}%`}</b></div><PrecisionSparkline values={cpuHistory} color="#22d3ee" label="Observed CPU history" /><small>{cpuHistory.length} observed samples · session-local history</small></div>
                <div className="mc-history-card"><div><span>MEMORY</span><b>{memory === null ? '—' : `${memory.toFixed(1)}%`}</b></div><PrecisionSparkline values={memoryHistory} color="#34d399" label="Observed Memory history" /><small>{memoryHistory.length} observed samples · session-local history</small></div>
              </div>
              <div className="mc-mini-note"><Clock3 className="h-4 w-4" /><span>This history is session-local and derived only from successful authoritative situation snapshots. It is not backfilled or simulated.</span></div>
            </TactileSurface>
            <TactileSurface as="section" className="mc-panel">
              <div className="mc-panel-head"><div><span className="mc-label">RECENT EVENTS</span><h2>Observed execution signals</h2></div><Radio className="h-5 w-5 text-cyan-300" /></div>
              <ObservedEvents item={source(situation, 'events')} onEventClick={(event) => { const id = String(event.id ?? event.event_id ?? event.type ?? 'event'); const kind = text(event, 'type', 'event_type', 'name', 'kind') ?? 'EVENT'; openInvestigation({ kind: 'subsystem', id, label: kind, eventId: text(event, 'id', 'event_id') ?? undefined, decisionId: text(event, 'decisionId', 'decision_id') ?? undefined, commandId: text(event, 'commandId', 'command_id') ?? undefined, transactionId: text(event, 'transactionId', 'transaction_id') ?? undefined, correlationId: text(event, 'correlationId', 'correlation_id') ?? undefined, evidence: { source: source(situation, 'events')?.path, state: source(situation, 'events')?.state, status: source(situation, 'events')?.status, latencyMs: source(situation, 'events')?.latencyMs, observedAt: text(event, 'timestamp', 'created_at', 'observedAt', 'occurredAt') ?? situation?.generatedAt, summary: text(event, 'message', 'description', 'summary') ?? 'Observed event payload supplied by the backend.', facts: Object.entries(event).filter(([, value]) => ['string','number','boolean'].includes(typeof value)).slice(0, 8).map(([label, value]) => ({ label, value: String(value) })) } }); }} />
            </TactileSurface>
          </section>
        </>
      )}

      {showGovernance && (
        <section className="mc-panel">
          <div className="mc-panel-head flex-wrap gap-3">
            <div>
              <span className="mc-label">EVIDENCE MATRIX</span>
              <h2>What the backend actually told us</h2>
            </div>
            <div className="flex items-center gap-2 ml-auto">
              <div className="kdo-topology__filters" role="group" aria-label="Filter backend sources">
                {(['all', 'ok', 'issues'] as const).map((filter) => (
                  <button
                    key={filter}
                    type="button"
                    onClick={() => setSourceFilter(filter)}
                    className={cn('kdo-filter-chip', sourceFilter === filter && 'is-active')}
                    aria-pressed={sourceFilter === filter}
                  >
                    {filter === 'all' ? 'ALL' : filter === 'ok' ? 'OBSERVED' : 'ISSUES'}
                  </button>
                ))}
              </div>
              <AlertTriangle className="h-5 w-5 text-amber-300" />
            </div>
          </div>
          <div className="mc-source-grid">
            {filteredSourceRows.map(([name, item]) => (
              <div
                key={name}
                onClick={() => investigateSource(name, item)}
                role={item ? 'button' : undefined}
                tabIndex={item ? 0 : undefined}
                onKeyDown={item ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); investigateSource(name, item); } } : undefined}
                className={item ? 'cursor-pointer' : undefined}
              >
                <SourceRow name={name} item={item} maxLatency={maxSourceLatency} />
              </div>
            ))}
          </div>
          {query.isFetching && <div className="mc-fetching"><RefreshCw className="h-3.5 w-3.5 animate-spin" /> refreshing authoritative situation…</div>}
        </section>
      )}

      <footer className="mc-footer"><span><CircleDashed className="h-3.5 w-3.5" /> Unknown is a valid state.</span><span><CheckCircle2 className="h-3.5 w-3.5" /> HTTP success is not execution verification.</span><span><ShieldCheck className="h-3.5 w-3.5" /> Authority is independent of organism health.</span></footer>
    </div>
  </PageContainer>;
}
