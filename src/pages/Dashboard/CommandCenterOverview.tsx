import { Command } from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';
import { useStore } from '../../store/useStore';
import { deriveTelemetryLink, formatAge, normalizeHealth } from '../../lib/observability';
import { toStateTone } from '../../lib/state-colors';
import { computeDelta, seriesFor } from '../../lib/metrics';
import { ActivityFeed } from './components/ActivityFeed';
import { AuthoritativeSignals, type SignalMetric } from './components/AuthoritativeSignals';
import { EnvBanner } from './components/EnvBanner';
import { GovernancePanel } from './components/GovernancePanel';
import { IncidentBanner } from './components/IncidentBanner';
import { SystemPosture } from './components/SystemPosture';
import { TimeRangeSelector, type TimeRange } from './components/TimeRangeSelector';
import { VitalSigns, buildVitalSignals } from './components/VitalSigns';

type Environment = 'production' | 'staging' | 'development';

const ENVIRONMENT: Environment =
  (import.meta.env.VITE_ENVIRONMENT as Environment | undefined) ?? 'production';

/** Window in seconds for each range option — used to compute metric deltas. */
const RANGE_WINDOW_SEC: Record<TimeRange, number> = {
  '1h': 3600,
  '24h': 86400,
  '7d': 604800,
  '30d': 2592000,
};

export function CommandCenterOverview() {
  // ── Store reads ────────────────────────────────────────────────
  const status = useStore((s) => s.systemStatus);
  const live = useStore((s) => s.isUsingLiveBackendData);
  const ws = useStore((s) => s.wsConnected);
  const lastSyncAt = useStore((s) => s.lastSyncAt);
  const workflows = useStore((s) => s.workflows);
  const incidents = useStore((s) => s.incidents);
  const stats = useStore((s) => s.stats);
  const resources = useStore((s) => s.systemResources);
  const activities = useStore((s) => s.activities);
  const metricsHistory = useStore((s) => s.metricsHistory);
  const credentialStatus = useStore((s) => s.credentialStatus);
  const credentialScopes = useStore((s) => s.credentialScopes);
  const operatorRole = useStore((s) => s.operatorRole);
  const autonomyLevel = useStore((s) => s.autonomyLevel);
  const guardian = useStore((s) => s.guardian);
  const neutralizeIncident = useStore((s) => s.neutralizeIncident);
  const setCommandPaletteOpen = useStore((s) => s.setCommandPaletteOpen);
  const setCurrentPage = useStore((s) => s.setCurrentPage);

  const [range, setRange] = useState<TimeRange>('24h');
  const [neutralizingId, setNeutralizingId] = useState<string | null>(null);

  // ── Derived facts ─────────────────────────────────────────────
  const link = deriveTelemetryLink({
    isConnected: Boolean(ws ?? live),
    isUsingLiveBackendData: live,
    lastSyncAt,
  });
  const health = normalizeHealth(status === 'operational' ? 'healthy' : status);
  const postureTone = toStateTone(typeof health === 'string' ? health : 'unknown');
  const activeWorkflows = workflows.filter((w) => w.status === 'running').length;
  const openCritical = incidents.filter(
    (i) =>
      i.severity === 'critical' &&
      i.status !== 'resolved' &&
      i.status !== 'neutralized',
  ).length;
  const lastSyncLabel = lastSyncAt ? formatAge(lastSyncAt) : 'never';

  // ── Vital signs ───────────────────────────────────────────────
  const vitalSignals = useMemo(
    () =>
      buildVitalSignals({
        wsConnected: Boolean(ws),
        live: Boolean(live),
        lastSyncLabel,
        activeWorkflows,
        totalWorkflows: workflows.length,
        criticalIncidents: openCritical,
      }),
    [ws, live, lastSyncLabel, activeWorkflows, workflows.length, openCritical],
  );

  // ── Metrics with real deltas ──────────────────────────────────
  // `systemResources` defaults to 0 when there's no live data. Treat 0 as
  // "unknown" ONLY when we know we're not live — otherwise trust the backend.
  const isLive = Boolean(live);
  const cpu = isLive ? resources.cpu_percent : null;
  const memory = isLive ? resources.memory_percent : null;
  const apiCalls = isLive ? stats.apiCalls : null;
  const windowSec = RANGE_WINDOW_SEC[range];

  const metrics: SignalMetric[] = useMemo(() => {
    const cpuDelta = computeDelta(metricsHistory, (p) => p.cpu, windowSec, range, true);
    const apiDelta = computeDelta(metricsHistory, (p) => p.apiCalls, windowSec, range);
    return [
      {
        key: 'cpu',
        label: 'CPU',
        value: cpu,
        unit: '%',
        formatter: (n) => n.toFixed(1),
        delta: cpuDelta,
        series: seriesFor(metricsHistory, (p) => p.cpu),
        threshold: 80,
        tone:
          cpu === null
            ? 'unknown'
            : cpu > 85
              ? 'critical'
              : cpu > 70
                ? 'degraded'
                : 'healthy',
        footnote: cpu === null ? 'awaiting telemetry' : undefined,
      },
      {
        key: 'memory',
        label: 'Memory',
        value: memory,
        unit: '%',
        formatter: (n) => n.toFixed(1),
        delta: undefined,
        series: undefined,
        tone:
          memory === null
            ? 'unknown'
            : memory > 90
              ? 'critical'
              : memory > 75
                ? 'degraded'
                : 'healthy',
        footnote: memory === null ? 'awaiting telemetry' : 'no history series',
      },
      {
        key: 'api',
        label: 'API events',
        value: apiCalls,
        formatter: (n) => n.toLocaleString(),
        delta: apiDelta,
        series: seriesFor(metricsHistory, (p) => p.apiCalls),
        tone: apiCalls === null ? 'unknown' : 'live',
        footnote: apiCalls === null ? 'awaiting telemetry' : undefined,
      },
      {
        key: 'active',
        label: 'Active flow',
        value: workflows.length > 0 ? activeWorkflows : null,
        formatter: (n) => String(n),
        delta: undefined,
        series: undefined,
        tone:
          workflows.length === 0
            ? 'unknown'
            : activeWorkflows > 0
              ? 'live'
              : 'unknown',
        footnote: workflows.length === 0 ? 'not reported' : `${workflows.length} total`,
      },
    ];
  }, [cpu, memory, apiCalls, activeWorkflows, workflows.length, metricsHistory, windowSec, range]);

  // ── Incidents ─────────────────────────────────────────────────
  const activeIncidents = useMemo(
    () =>
      incidents.filter(
        (i) =>
          i.status !== 'resolved' &&
          i.status !== 'neutralized' &&
          i.severity !== 'low' &&
          i.severity !== 'unknown',
      ),
    [incidents],
  );

  // ── Handlers (wired to store) ─────────────────────────────────
  const handleNeutralize = useCallback(
    async (id: string) => {
      setNeutralizingId(id);
      try {
        await neutralizeIncident(id);
      } catch (err) {
        // The store's showToast already surfaces the message; swallow here.
        void err;
      } finally {
        setNeutralizingId(null);
      }
    },
    [neutralizeIncident],
  );

  const handleOpenIncident = useCallback(
    (id: string) => {
      setCurrentPage(`guardian/incidents/${id}`);
    },
    [setCurrentPage],
  );

  const handleOpenEvent = useCallback(
    (id: string) => {
      setCurrentPage(`activity/${id}`);
    },
    [setCurrentPage],
  );

  return (
    <section className="cc-shell" aria-label="Command center overview">
      <div className="cc-grid-bg" />

      <div className="relative space-y-4">
        <EnvBanner environment={ENVIRONMENT} />

        {/* Header */}
        <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-4">
          <div>
            <div className="text-[10px] font-medium tracking-[0.14em] text-slate-500 uppercase">
              KDO · Command Center
            </div>
            <h1 className="mt-1 text-xl font-semibold text-slate-100 tracking-tight">
              Operational command surface
            </h1>
            <p className="mt-1 text-xs text-slate-500 max-w-xl leading-relaxed">
              Owner cockpit for system posture, governed actions, and backend-observed state.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <TimeRangeSelector value={range} onChange={setRange} />
            <button
              type="button"
              onClick={() => setCommandPaletteOpen(true)}
              className="cc-command-btn"
              aria-label="Open command palette"
            >
              <Command className="w-4 h-4" aria-hidden="true" />
              <span>Command palette</span>
              <kbd>⌘K</kbd>
            </button>
          </div>
        </div>

        {/* Hero row */}
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.6fr)] gap-4">
          <SystemPosture
            tone={postureTone}
            label={
              postureTone === 'unknown'
                ? 'Unknown'
                : postureTone === 'healthy'
                  ? 'Operational'
                  : postureTone === 'degraded'
                    ? 'Degraded'
                    : 'Outage'
            }
            detail={
              live
                ? `Observed via ${link === 'live' ? 'authoritative feed' : 'polling'}`
                : 'No live feed connected'
            }
            sinceLabel={lastSyncAt ? `last sync ${lastSyncLabel}` : undefined}
          />
          <VitalSigns signals={vitalSignals} />
        </div>

        {/* Body: Signals + Governance │ Activity */}
        <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1.45fr)_minmax(0,0.8fr)] gap-4">
          <div className="space-y-4">
            <AuthoritativeSignals live={Boolean(live)} metrics={metrics} />
            <GovernancePanel
              operatorRole={operatorRole}
              credentialStatus={credentialStatus}
              credentialScopes={credentialScopes}
              autonomyLevel={autonomyLevel}
              guardian={guardian}
            />
          </div>

          <div className="hidden xl:block">
            <ActivityFeed events={activities} live={Boolean(live)} onOpenEvent={handleOpenEvent} />
          </div>
        </div>

        {/* Activity on smaller screens */}
        <div className="xl:hidden">
          <ActivityFeed events={activities} live={Boolean(live)} onOpenEvent={handleOpenEvent} />
        </div>

        {/* Incidents */}
        <IncidentBanner
          incidents={activeIncidents}
          onNeutralize={handleNeutralize}
          onOpen={handleOpenIncident}
          neutralizingId={neutralizingId}
        />
      </div>
    </section>
  );
}
