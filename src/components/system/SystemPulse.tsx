import { useEffect, useMemo, useState } from 'react';
import { Activity, AlertTriangle, CheckCircle2, ChevronDown, CircleHelp, CloudOff, Layers3, RadioTower, RefreshCw, Workflow } from 'lucide-react';
import { useStore } from '../../store/useStore';

type PulseState = 'healthy' | 'degraded' | 'offline' | 'unknown';

function freshnessState(lastSyncAt: string | null, isLive: boolean, now: number): PulseState {
  if (!lastSyncAt || !isLive) return 'unknown';
  const timestamp = Date.parse(lastSyncAt);
  if (!Number.isFinite(timestamp)) return 'unknown';
  const age = Math.max(0, now - timestamp);
  if (age > 120_000) return 'degraded';
  return 'healthy';
}

function ageLabel(lastSyncAt: string | null, now: number): string {
  if (!lastSyncAt) return 'No successful sync recorded';
  const timestamp = Date.parse(lastSyncAt);
  if (!Number.isFinite(timestamp)) return 'Sync time unavailable';
  const seconds = Math.max(0, Math.floor((now - timestamp) / 1000));
  if (seconds < 10) return 'Updated just now';
  if (seconds < 60) return `Updated ${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `Updated ${minutes}m ago`;
  return `Updated ${Math.floor(minutes / 60)}h ago`;
}

function SignalIcon({ state }: { state: PulseState }) {
  if (state === 'healthy') return <CheckCircle2 aria-hidden="true" />;
  if (state === 'degraded') return <AlertTriangle aria-hidden="true" />;
  if (state === 'offline') return <CloudOff aria-hidden="true" />;
  return <CircleHelp aria-hidden="true" />;
}

/** Frontend-only signal summary shown inside diagnostics. It reflects client state and never probes or invents backend health. */
export function SystemPulse() {
  const [now, setNow] = useState(() => Date.now());
  const [expanded, setExpanded] = useState(false);
  const isLive = useStore((s) => s.isUsingLiveBackendData);
  const wsConnected = useStore((s) => s.wsConnected);
  const lastSyncAt = useStore((s) => s.lastSyncAt);
  const healthMatrix = useStore((s) => s.healthMatrix);
  const integrationStatus = useStore((s) => s.integrationStatus);
  const workflowMetrics = useStore((s) => s.workflowMetrics);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 15_000);
    return () => window.clearInterval(timer);
  }, []);

  const apiState = useMemo(() => freshnessState(lastSyncAt, isLive, now), [lastSyncAt, isLive, now]);
  const realtimeState: PulseState = wsConnected ? 'healthy' : 'offline';
  const knownIntegrations = integrationStatus.length;
  const unhealthyIntegrations = integrationStatus.filter((item) => item.healthy === false).length;
  const integrationState: PulseState = knownIntegrations === 0
    ? 'unknown'
    : unhealthyIntegrations > 0 ? 'degraded' : 'healthy';
  const knownServices = healthMatrix.length;
  const healthyServiceStatuses = ['healthy', 'ok', 'operational', 'ready', 'up'];
  const unhealthyServiceStatuses = ['unhealthy', 'degraded', 'down', 'failed', 'offline', 'error', 'critical'];
  const unhealthyServices = healthMatrix.filter((item) => unhealthyServiceStatuses.includes(String(item.status || '').toLowerCase())).length;
  const servicesWithKnownState = healthMatrix.filter((item) => {
    const status = String(item.status || '').toLowerCase();
    return healthyServiceStatuses.includes(status) || unhealthyServiceStatuses.includes(status);
  }).length;
  const serviceState: PulseState = knownServices === 0 || servicesWithKnownState === 0
    ? 'unknown'
    : unhealthyServices > 0 ? 'degraded'
      : servicesWithKnownState === knownServices ? 'healthy' : 'unknown';

  const states = [apiState, realtimeState, integrationState, serviceState];
  const overall: PulseState = states.includes('offline') ? 'offline'
    : states.includes('degraded') ? 'degraded'
      : states.every((state) => state === 'healthy') ? 'healthy' : 'unknown';
  const overallLabel = overall === 'healthy' ? 'Signals healthy'
    : overall === 'degraded' ? 'Attention advised'
      : overall === 'offline' ? 'Realtime offline' : 'Partial visibility';

  return (
    <section className={`kdo-system-pulse is-${overall}`} aria-label="System Pulse">
      <div className="kdo-system-pulse-main">
        <div className="kdo-system-pulse-brand">
          <span className="kdo-system-pulse-mark"><Activity aria-hidden="true" /></span>
          <span className="kdo-system-pulse-heading">SYSTEM PULSE</span>
          <span className={`kdo-system-pulse-overall is-${overall}`}><i />{overallLabel}</span>
        </div>
        <div className="kdo-system-pulse-signals" aria-label="Current signal summary">
          <span className={`kdo-pulse-signal is-${apiState}`} title={`API data: ${ageLabel(lastSyncAt, now)}`}>
            <SignalIcon state={apiState} /><b>API data</b><small>{apiState === 'healthy' ? 'Fresh' : apiState === 'degraded' ? 'Stale' : 'Unknown'}</small>
          </span>
          <span className={`kdo-pulse-signal is-${realtimeState}`} title="Realtime connection state">
            <SignalIcon state={realtimeState} /><b>Realtime</b><small>{wsConnected ? 'Connected' : 'Offline'}</small>
          </span>
          <span className={`kdo-pulse-signal is-${integrationState}`} title="Integration status reported to this frontend">
            <SignalIcon state={integrationState} /><b>Integrations</b><small>{knownIntegrations ? `${unhealthyIntegrations} degraded / ${knownIntegrations}` : 'Unknown'}</small>
          </span>
          <span className={`kdo-pulse-signal is-${serviceState}`} title="Service health reported to this frontend">
            <SignalIcon state={serviceState} /><b>Services</b><small>{knownServices ? `${unhealthyServices} needs review / ${knownServices}` : 'Unknown'}</small>
          </span>
        </div>
        <button type="button" className="kdo-system-pulse-toggle" aria-expanded={expanded} onClick={() => setExpanded((value) => !value)}>
          <span>{expanded ? 'Less' : 'Details'}</span><ChevronDown aria-hidden="true" />
        </button>
      </div>
      {expanded && (
        <div className="kdo-system-pulse-details">
          <div className="kdo-pulse-detail"><RefreshCw aria-hidden="true" /><span><b>Data freshness</b><small>{ageLabel(lastSyncAt, now)} · 2-minute freshness threshold</small></span></div>
          <div className="kdo-pulse-detail"><RadioTower aria-hidden="true" /><span><b>Realtime transport</b><small>{wsConnected ? 'Connected in this browser session' : 'Not connected; realtime updates may be unavailable'}</small></span></div>
          <div className="kdo-pulse-detail"><Layers3 aria-hidden="true" /><span><b>Integration coverage</b><small>{knownIntegrations ? `${knownIntegrations} reported integration(s); ${unhealthyIntegrations} flagged unhealthy` : 'No integration health records are currently available to this UI'}</small></span></div>
          <div className="kdo-pulse-detail"><Workflow aria-hidden="true" /><span><b>Workflow counters</b><small>{`${workflowMetrics.running} running · ${workflowMetrics.queued} queued · ${workflowMetrics.failed_today} failed today`}</small></span></div>
          <p className="kdo-system-pulse-note">Frontend summary only. “Unknown” means this browser has no current evidence; it does not mean the underlying service is healthy or unhealthy.</p>
        </div>
      )}
    </section>
  );
}
