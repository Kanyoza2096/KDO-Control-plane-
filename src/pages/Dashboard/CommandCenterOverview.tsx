import { Command } from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';
import { useStore } from '../../store/useStore';
import { deriveTelemetryLink, formatAge, normalizeHealth } from '../../lib/observability';
import { toStateTone } from '../../lib/state-colors';
import { AuthoritativeSignals, type SignalMetric } from './components/AuthoritativeSignals';
import { EnvBanner } from './components/EnvBanner';
import { GovernancePanel, type GovernanceEvidence } from './components/GovernancePanel';
import { IncidentBanner, type Incident } from './components/IncidentBanner';
import { LiveWire } from './components/LiveWire';
import type { WireEvent } from './components/LiveWireEvent';
import { OnCallStrip, type OnCallPerson } from './components/OnCallStrip';
import { SystemPosture } from './components/SystemPosture';
import { TimeRangeSelector, type TimeRange } from './components/TimeRangeSelector';
import {
  VitalSigns,
  buildVitalSignals,
} from './components/VitalSigns';

type Environment = 'production' | 'staging' | 'development';

// These two would come from backend config or a Vite env var in production.
const ENVIRONMENT: Environment = 'production';

export function CommandCenterOverview() {
  const status = useStore((s) => s.systemStatus);
  const live = useStore((s) => s.isUsingLiveBackendData);
  const ws = useStore((s) => s.wsConnected);
  const lastSyncAt = useStore((s) => s.lastSyncAt);
  const workflows = useStore((s) => s.workflows);
  const incidents = useStore((s) => s.incidents);
  const stats = useStore((s) => s.stats);
  const resources = useStore((s) => s.systemResources);
  const setCommandPaletteOpen = useStore((s) => s.setCommandPaletteOpen);

  const [range, setRange] = useState<TimeRange>('24h');

  // ── Derived facts ────────────────────────────────────────────────
  const link = deriveTelemetryLink({
    isConnected: Boolean(ws ?? live),
    isUsingLiveBackendData: live,
    lastSyncAt,
  });
  const health = normalizeHealth(status === 'operational' ? 'healthy' : status);
  const postureTone = toStateTone(typeof health === 'string' ? health : 'unknown');
  const active = workflows.filter((w) => w.status === 'running').length;
  const openCritical = incidents.filter(
    (i) => i.severity === 'critical' && i.status !== 'resolved',
  ).length;
  const lastSyncLabel = lastSyncAt ? formatAge(lastSyncAt) : 'never';

  // ── Vital signs ──────────────────────────────────────────────────
  const vitalSignals = useMemo(
    () =>
      buildVitalSignals({
        wsConnected: Boolean(ws),
        live: Boolean(live),
        lastSyncLabel,
        activeWorkflows: active,
        totalWorkflows: workflows.length,
        criticalIncidents: openCritical,
      }),
    [ws, live, lastSyncLabel, active, workflows.length, openCritical],
  );

  // ── Hero metrics ─────────────────────────────────────────────────
  const cpu = resources?.cpu_percent ?? null;
  const memory = resources?.memory_percent ?? null;
  const apiCalls =
    typeof stats?.apiCalls === 'number' ? stats.apiCalls : null;

  const metrics: SignalMetric[] = useMemo(
    () => [
      {
        key: 'cpu',
        label: 'CPU',
        value: cpu,
        unit: '%',
        formatter: (n) => n.toFixed(1),
        // No historical series wired yet → no delta, no sparkline, but honest footnote
        delta: undefined,
        series: undefined,
        tone: cpu === null ? 'unknown' : cpu > 85 ? 'critical' : cpu > 70 ? 'degraded' : 'healthy',
        footnote: cpu === null ? 'awaiting telemetry' : 'rolling avg',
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
        footnote: memory === null ? 'awaiting telemetry' : 'rolling avg',
      },
      {
        key: 'api',
        label: 'API events',
        value: apiCalls,
        formatter: (n) => n.toLocaleString(),
        delta: undefined,
        series: undefined,
        tone: apiCalls === null ? 'unknown' : 'live',
        footnote: apiCalls === null ? 'awaiting telemetry' : `in last ${range}`,
      },
      {
        key: 'active',
        label: 'Active flow',
        value: workflows.length > 0 ? active : null,
        formatter: (n) => String(n),
        delta: undefined,
        series: undefined,
        tone: workflows.length === 0 ? 'unknown' : active > 0 ? 'live' : 'unknown',
        footnote: workflows.length === 0 ? 'not reported' : 'workflows',
      },
    ],
    [cpu, memory, apiCalls, active, workflows.length, range],
  );

  // ── Governance evidence (wired if backend supports; otherwise null → panel shows "awaiting") ─
  // NOTE: replace this null with real derived data once your API surfaces policy events.
  const governanceEvidence: GovernanceEvidence | null = null;

  // ── Incidents (mapped to new Incident shape) ─────────────────────
  const mappedIncidents: Incident[] = useMemo(
    () =>
      incidents
        .filter((i) => i.severity === 'critical' && i.status !== 'resolved')
        .map((i) => ({
          id: i.id,
          title: i.title ?? i.summary ?? 'Untitled incident',
          severity: 'critical' as const,
          openedAt: typeof i.openedAt === 'number' ? i.openedAt : Date.now(),
          owner: i.owner ?? 'on-call',
        })),
    [incidents],
  );

  // ── Live wire events (mapped; empty array is honest) ─────────────
  // Replace with real events from the store when available.
  const wireEvents: ReadonlyArray<WireEvent> = useMemo(() => [], []);

  // ── On-call (empty until backend provides) ───────────────────────
  const onCall: ReadonlyArray<OnCallPerson> = useMemo(() => [], []);

  // ── Handlers ─────────────────────────────────────────────────────
  const handleAcknowledge = useCallback((id: string) => {
    // Wire to store action: acknowledgeIncident(id)
    void id;
  }, []);
  const handleSnooze = useCallback((id: string) => {
    // Wire to store action: snoozeIncident(id, durationMs)
    void id;
  }, []);
  const handleOpenIncident = useCallback((id: string) => {
    // Wire to router push: `/dashboard/incidents/${id}`
    void id;
  }, []);
  const handleOpenEvent = useCallback((id: string) => {
    // Wire to router push: `/dashboard/events/${id}`
    void id;
  }, []);

  return (
    <section className="cc-shell" aria-label="Command center overview">
      <div className="cc-grid-bg" />

      <div className="relative space-y-4">
        {/* ── Environment banner (non-negotiable) ─────────────────── */}
        <EnvBanner environment={ENVIRONMENT} />

        {/* ── Header row ──────────────────────────────────────────── */}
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
            <OnCallStrip people={onCall} openIncidents={openCritical} />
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

        {/* ── Hero row: SystemPosture + VitalSigns ────────────────── */}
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

        {/* ── Body: Signals + Governance (left) │ Live wire (right) ─ */}
        <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1.45fr)_minmax(0,0.8fr)] gap-4">
          <div className="space-y-4">
            <AuthoritativeSignals live={Boolean(live)} metrics={metrics} />
            <GovernancePanel evidence={governanceEvidence} />
          </div>

          <div className="hidden xl:block">
            <LiveWire events={wireEvents} live={Boolean(live)} onOpenEvent={handleOpenEvent} />
          </div>
        </div>

        {/* ── Live wire on smaller screens falls below ────────────── */}
        <div className="xl:hidden">
          <LiveWire events={wireEvents} live={Boolean(live)} onOpenEvent={handleOpenEvent} />
        </div>

        {/* ── Incident intervention ────────────────────────────────── */}
        <IncidentBanner
          incidents={mappedIncidents}
          onAcknowledge={handleAcknowledge}
          onSnooze={handleSnooze}
          onOpen={handleOpenIncident}
        />
      </div>
    </section>
  );
}
