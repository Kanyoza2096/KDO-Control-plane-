import { useMemo, useState } from 'react';
import { Activity, AlertTriangle, Clock3, Database, Gauge, Radio, RefreshCw, Server, ShieldCheck, WifiOff } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { useBackendQuery } from '../../hooks/useBackendQuery';
import { api } from '../../lib/apiClient';
import { cn } from '../../lib/utils';

function StatusPill({ state }: { state: string }) {
  const normalized = String(state || 'unknown').toLowerCase();
  const tone = normalized === 'healthy' || normalized === 'up' || normalized === 'connected' || normalized === 'operational'
    ? 'good'
    : normalized === 'degraded' || normalized === 'warning' || normalized === 'stale'
      ? 'warn'
      : 'bad';
  return <span className={cn('ow-pill', tone)}><span />{String(state || 'UNKNOWN').toUpperCase()}</span>;
}

export function ObservabilityWall() {
  const live = useStore(s => s.isUsingLiveBackendData);
  const ws = useStore(s => s.wsConnected);
  const status = useStore(s => s.systemStatus);
  const health = useStore(s => s.healthMatrix);
  const providers = useStore(s => s.aiProviderHealth);
  const integrations = useStore(s => s.integrationStatus);
  const workflows = useStore(s => s.workflowMetrics);
  const resources = useStore(s => s.systemResources);
  const lastSyncAt = useStore(s => s.lastSyncAt);
  const [window, setWindow] = useState<'15m' | '1h' | '6h' | '24h'>('1h');
  const gatewayQuery = useBackendQuery(['gateway-observability'], () => api.getGatewayObservability(), { enabled: live, staleTime: 5000 });
  const gateway = (gatewayQuery.data as any)?.data;
  const sloQuery = useBackendQuery(['gateway-slo'], () => api.getGatewaySlo(), { enabled: live, staleTime: 5000 });
  const slo = (sloQuery.data as any)?.data;

  const healthyServices = health.filter(h => ['healthy', 'up', 'operational'].includes(String(h.status).toLowerCase())).length;
  const criticalServices = health.filter(h => ['critical', 'down', 'unhealthy'].includes(String(h.status).toLowerCase())).length;
  const healthyProviders = providers.filter(p => p.available).length;
  const connectedIntegrations = integrations.filter(i => i.healthy).length;

  const syncAge = useMemo(() => {
    if (!lastSyncAt) return 'NO SAMPLE';
    const seconds = Math.max(0, Math.round((Date.now() - new Date(lastSyncAt).getTime()) / 1000));
    if (seconds < 60) return `${seconds}s ago`;
    if (seconds < 3600) return `${Math.round(seconds / 60)}m ago`;
    return `${Math.round(seconds / 3600)}h ago`;
  }, [lastSyncAt]);

  return (
    <section className="ow-shell" aria-label="KDO observability command wall">
      <header className="ow-header">
        <div>
          <div className="ow-kicker"><Activity className="w-3.5 h-3.5" /> OBSERVABILITY // UNIFIED SIGNAL PLANE</div>
          <h2>System Telemetry Wall</h2>
          <p>Backend-observed health, latency, capacity and execution posture. No synthetic samples.</p>
        </div>
        <div className="ow-window" role="group" aria-label="Telemetry window">
          {(['15m', '1h', '6h', '24h'] as const).map(w => (
            <button key={w} type="button" onClick={() => setWindow(w)} className={cn(window === w && 'active')}>{w}</button>
          ))}
        </div>
      </header>

      <div className="ow-truthbar">
        <div><span>FEED</span><b>{live ? 'AUTHORITATIVE' : 'UNAVAILABLE'}</b></div>
        <div><span>SYNC</span><b>{syncAge}</b></div>
        <div><span>REALTIME</span><b>{ws ? 'CONNECTED' : 'DISCONNECTED'}</b></div>
        <div><span>POSTURE</span><b>{String(status || 'UNKNOWN').toUpperCase()}</b></div>
        <div><span>WINDOW</span><b>{window.toUpperCase()}</b></div>
      </div>

      {!live && (
        <div className="ow-unavailable"><WifiOff className="w-4 h-4" /><div><strong>Authoritative telemetry unavailable</strong><span>Charts and operational values are intentionally withheld until the backend provides a live sample.</span></div></div>
      )}

      <div className="ow-grid">
        <div className="ow-card ow-span-2">
          <div className="ow-card-head"><div><span>SERVICE FABRIC</span><h3>Dependency health</h3></div><Server className="w-4 h-4" /></div>
          {health.length ? <div className="ow-service-list">{health.slice(0, 8).map(item => (
            <div className="ow-service" key={item.service}><div className="ow-service-name"><Database className="w-3.5 h-3.5" />{item.service}</div><span>{Number.isFinite(item.latency_ms) ? `${item.latency_ms} ms` : '—'}</span><StatusPill state={item.status} /></div>
          ))}</div> : <Empty label="No backend service inventory reported." />}
          <div className="ow-foot"><span>{healthyServices} healthy</span><span>{criticalServices} critical</span></div>
        </div>

        <div className="ow-card">
          <div className="ow-card-head"><div><span>CAPACITY</span><h3>Resource posture</h3></div><Gauge className="w-4 h-4" /></div>
          <Metric label="CPU" value={live && Number.isFinite(resources.cpu_percent) ? `${resources.cpu_percent.toFixed(1)}%` : '—'} />
          <Metric label="MEMORY" value={live && Number.isFinite(resources.memory_percent) ? `${resources.memory_percent.toFixed(1)}%` : '—'} />
          <Metric label="DISK" value={live && Number.isFinite(resources.disk_percent) ? `${resources.disk_percent.toFixed(1)}%` : '—'} />
        </div>

        <div className="ow-card">
          <div className="ow-card-head"><div><span>EXECUTION</span><h3>Workflow pressure</h3></div><RefreshCw className="w-4 h-4" /></div>
          <Metric label="RUNNING" value={live ? workflows.running : '—'} />
          <Metric label="QUEUED" value={live ? workflows.queued : '—'} />
          <Metric label="FAILED / DAY" value={live ? workflows.failed_today : '—'} danger={live && workflows.failed_today > 0} />
          <Metric label="COMPLETED / DAY" value={live ? workflows.completed_today : '—'} />
        </div>

        <div className="ow-card">
          <div className="ow-card-head"><div><span>GATEWAY</span><h3>Edge telemetry</h3></div><Activity className="w-4 h-4" /></div>
          <Metric label="REQUESTS" value={live && gateway ? gateway.requests?.total ?? '—' : '—'} />
          <Metric label="5XX" value={live && gateway ? gateway.requests?.errors_5xx ?? '—' : '—'} danger={live && Boolean(gateway?.requests?.errors_5xx)} />
          <Metric label="UPSTREAM" value={live && gateway ? gateway.upstream?.total ?? '—' : '—'} />
          <div className="ow-foot"><span>{gateway ? `INSTANCE ${gateway.process?.pid ?? '—'}` : 'NO SAMPLE'}</span><span>PROCESS SCOPE</span></div>
        </div>

        <div className="ow-card">
          <div className="ow-card-head"><div><span>AI FABRIC</span><h3>Provider availability</h3></div><ShieldCheck className="w-4 h-4" /></div>
          {providers.length ? <div className="ow-mini-list">{providers.slice(0, 5).map(p => <div key={`${p.provider}-${p.model}`}><span>{p.provider}</span><b>{p.available ? (Number.isFinite(p.latency_ms) ? `${p.latency_ms}ms` : 'AVAILABLE') : 'UNAVAILABLE'}</b></div>)}</div> : <Empty label="No provider health reported." />}
          <div className="ow-foot"><span>{healthyProviders}/{providers.length || 0} available</span></div>
        </div>

        <div className="ow-card">
          <div className="ow-card-head"><div><span>INTEGRATIONS</span><h3>Connector posture</h3></div><Radio className="w-4 h-4" /></div>
          {integrations.length ? <div className="ow-mini-list">{integrations.slice(0, 5).map(i => <div key={i.id}><span>{i.platform}</span><StatusPill state={i.healthy ? 'healthy' : 'unhealthy'} /></div>)}</div> : <Empty label="No connector health reported." />}
          <div className="ow-foot"><span>{connectedIntegrations}/{integrations.length || 0} healthy</span></div>
        </div>

        <div className="ow-card">
          <div className="ow-card-head"><div><span>SLO</span><h3>Gateway reliability budget</h3></div><Clock3 className="w-4 h-4" /></div>
          <Metric label="AVAILABILITY" value={live && slo?.availability != null ? `${(slo.availability * 100).toFixed(2)}%` : '—'} />
          <Metric label="P95 LATENCY" value={live && slo?.latency_p95_seconds != null ? `${slo.latency_p95_seconds}s` : '—'} />
          <Metric label="BUDGET" value={live && slo?.error_budget_remaining != null ? `${(slo.error_budget_remaining * 100).toFixed(2)} pp` : '—'} danger={live && slo?.error_budget_remaining < 0} />
          <div className="ow-foot"><span>INSTANCE SCOPE</span><span>5XX + LATENCY</span></div>
        </div>

        <div className="ow-card ow-span-2 ow-incident">
          <div className="ow-card-head"><div><span>OPERATIONS</span><h3>Incident posture</h3></div><AlertTriangle className="w-4 h-4" /></div>
          <div className="ow-incident-row"><div><strong>{live ? 'Backend incident stream' : 'Incident stream unavailable'}</strong><span>{live ? 'Open incidents are projected from authoritative backend state.' : 'No incident state is shown while the live feed is unavailable.'}</span></div><StatusPill state={live ? 'connected' : 'unknown'} /></div>
        </div>
      </div>
    </section>
  );
}

function Metric({ label, value, danger = false }: { label: string; value: string | number; danger?: boolean }) {
  return <div className="ow-metric"><span>{label}</span><strong className={danger ? 'danger' : ''}>{value}</strong></div>;
}

function Empty({ label }: { label: string }) {
  return <div className="ow-empty"><Clock3 className="w-4 h-4" />{label}</div>;
}
