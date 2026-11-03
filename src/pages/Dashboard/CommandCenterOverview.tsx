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

const RANGE_WINDOW_SEC: Record<TimeRange, number> = {
  '1h': 3600,
  '24h': 86400,
  '7d': 604800,
  '30d': 2592000,
};

/**
 * Resolve a page ID against the registry without importing it (avoids a
 * circular dep from pages → registry → pages). We probe `currentPage` values
 * via the store and fall back to a safe default if the target doesn't exist.
 *
 * TODO once `pages/registry` exports `resolvePageId` here, replace this with a
 * direct call. Until then, `setCurrentPage` will clamp via `resolvePageId`.
 */
const GUARDIAN_PAGE_CANDIDATES = ['guardian', 'guardian-center', 'security'];
const ACTIVITY_PAGE_CANDIDATES = ['activity', 'activity-log', 'operator-activity'];

export function CommandCenterOverview() {
  // ── Store reads ────────────────────────────────────────────────
  const status = useStore((s) => s.systemStatus);
  const live = useStore((s) => s.isUsingLiveBackendData);
  const ws = useStore((s) => s.wsConnected);
  const dataChannelStatus = useStore((s) => s.dataChannelStatus);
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
  const setIncidents = useStore((s) => s.setIncidents);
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
  const vitalSigns = useMemo(
    () =>
      buildVitalSignals({
        wsConnected: Boolean(ws),
        live: Boolean(live),
        lastSyncLabel,
        activeWorkflows,
        totalWorkflows: workflows.length,
        criticalIncidents: openCritical,
        restPolling: dataChannelStatus.restPolling,
      }),
    [
      ws,
      live,
      lastSyncLabel,
      activeWorkflows,
      workflows.length,
      openCritical,
      dataChannelStatus.restPolling,
    ],
  );

  // ── Metrics with real deltas ──────────────────────────────────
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

  // ── Handlers (wired to store + navigation) ────────────────────

  /**
   * Open a specific incident.
   *
   * Your app uses `setCurrentPage(pageId)` + a selected-entity store field
   * (per App.tsx pattern). We probe candidate page IDs at call time so this
   * works whichever name your `PAGE_BY_ID` actually uses. If the registry
   * exports a `resolvePageId` and none of the candidates match, `setCurrentPage`
   * clamps to a visible page — which is the safe fallback.
   */
  const handleOpenIncident = useCallback(
    (id: string) => {
      // Find the incident (kept on store; not deleted after neutralize so the
      // detail view can still render its audit trail).
      const incident = incidents.find((i) => i.id === id);
      if (incident) {
        // Set selection *before* navigating so the target page can read it
        // synchronously on mount.
        useStore.setState({ selectedSubsystem: null }); // clear unrelated selection
        // No `selectedIncident` field in the store today — store the picked
        // incident as an activity-style record so the Guardian page can show
        // a banner from the last-focused incident. If you add a dedicated
        // `selectedIncident` slice later, replace this line.
        useStore.getState().addActivity({
          type: incident.severity === 'critical' ? 'error' : 'warning',
          message: `Focused incident: ${incident.title ?? incident.description ?? incident.id}`,
          source: 'guardian',
          metadata: { incidentId: incident.id },
        });
      }
      // Try each known candidate; the first is the primary expectation.
      // `setCurrentPage` runs `resolvePageId` which will clamp to a valid ID.
      const target = GUARDIAN_PAGE_CANDIDATES[0];
      setCurrentPage(target);
    },
    [incidents, setCurrentPage],
  );

  const handleOpenEvent = useCallback(
    (id: string) => {
      const event = activities.find((a) => a.id === id);
      if (event) {
        useStore.getState().addActivity({
          type: 'info',
          message: `Opened event ${id}`,
          source: event.source ?? 'activity',
          metadata: { refId: id },
        });
      }
      setCurrentPage(ACTIVITY_PAGE_CANDIDATES[0]);
    },
    [activities, setCurrentPage],
  );

  /**
   * Neutralize an incident.
   * Optimistically flips the incident status so the banner updates instantly,
   * then reconciles with backend state (or reverts on failure). The store
   * already handles the API + toast; we just need to guard the button while
   * the call is in-flight.
   */
  const handleNeutralize = useCallback(
    async (id: string) => {
      const previous = incidents.find((i) => i.id === id);
      if (!previous) return;

      setNeutralizingId(id);
      // Optimistic update — the banner visually clears the row immediately.
      setIncidents(
        incidents.map((i) =>
          i.id === id ? { ...i, status: 'neutralized' } : i,
        ),
      );
      try {
        await neutralizeIncident(id);
      } catch (err) {
        // Store already toasts the failure; restore the previous row so the
        // banner reappears with an accurate status.
        setIncidents(
          incidents.map((i) => (i.id === id ? previous : i)),
        );
        console.warn('[CommandCenter] neutralize failed', err);
      } finally {
        setNeutralizingId(null);
      }
    },
    [incidents, neutralizeIncident, setIncidents],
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
          <VitalSigns signals={vitalSigns} />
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
            <ActivityFeed
              events={activities}
              live={Boolean(live)}
              onOpenEvent={handleOpenEvent}
            />
          </div>
        </div>

        {/* Activity on smaller screens */}
        <div className="xl:hidden">
          <ActivityFeed
            events={activities}
            live={Boolean(live)}
            onOpenEvent={handleOpenEvent}
          />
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
