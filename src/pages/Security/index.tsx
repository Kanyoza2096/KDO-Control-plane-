import '../../styles/elite-operations-workspaces.css';
import { PageContainer } from '../../components/layout/PageContainer';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { StatCard } from '../../components/ui/StatCard';
import { AwaitingTelemetry, asList } from '../../components/ui/AwaitingTelemetry';
import { useBackendQuery } from '../../hooks/useBackendQuery';
import { api } from '../../lib/apiClient';
import { useStore } from '../../store/useStore';
import {
  deriveTelemetryLink,
  displayMetric,
  formatAge,
  observeNumber,
  telemetryLabel,
} from '../../lib/observability';
import {
  ShieldCheck,
  Lock,
  AlertTriangle,
  Key,
  RefreshCw,
  Users,
} from 'lucide-react';

/**
 * Security Center — backend telemetry only.
 * Never invents "0 Critical" or "SOC2 Compliant" when the organism is silent.
 */

function pickNum(obj: any, ...keys: string[]): number | null {
  if (!obj || typeof obj !== 'object') return null;
  for (const k of keys) {
    const v = obj[k];
    if (typeof v === 'number' && Number.isFinite(v)) return v;
  }
  return null;
}

export function SecurityPage() {
  const showToast = useStore((s) => s.showToast);
  const isLive = useStore((s) => s.isUsingLiveBackendData);
  const lastSyncAt = useStore((s) => s.lastSyncAt);
  const wsConnected = useStore((s) => s.wsConnected);
  const incidents = useStore((s) => s.incidents);

  const link = deriveTelemetryLink({
    isConnected: Boolean(wsConnected ?? isLive),
    isUsingLiveBackendData: isLive,
    lastSyncAt,
  });

  const healthQ = useBackendQuery(['security', 'system-health'], () => api.getSystemHealth(), {
    refetchInterval: 15_000,
  });
  const deepQ = useBackendQuery(['security', 'deep-health'], () => api.getDeepHealth(), {
    refetchInterval: 20_000,
  });
  const keysQ = useBackendQuery(['security', 'keys'], () => api.getKeys(), {
    refetchInterval: 30_000,
  });
  const alertsQ = useBackendQuery(['security', 'alerts'], () => api.getAlerts(), {
    refetchInterval: 12_000,
  });
  const rateQ = useBackendQuery(['security', 'rate-limits'], () => api.getRateLimits(), {
    refetchInterval: 20_000,
  });

  const deepPayload = deepQ.data as any;
  const healthPayload = healthQ.data as any;
  const payload =
    deepPayload && typeof deepPayload === 'object' && Object.keys(deepPayload).length > 0
      ? deepPayload
      : healthPayload ?? {};
  const securityBlock = payload.security ?? payload.iam ?? payload;

  const failedAuths = observeNumber(
    pickNum(securityBlock, 'failed_auths', 'failedAuths', 'auth_failures', 'failed_logins'),
    securityBlock && Object.keys(securityBlock).length ? 'backend' : 'none'
  );
  const activeSessions = observeNumber(
    pickNum(securityBlock, 'active_sessions', 'activeSessions', 'sessions'),
    securityBlock && Object.keys(securityBlock).length ? 'backend' : 'none'
  );
  const privilegeAlerts = observeNumber(
    pickNum(securityBlock, 'privilege_alerts', 'privilegeAlerts', 'rbac_violations'),
    securityBlock && Object.keys(securityBlock).length ? 'backend' : 'none'
  );

  const keys = asList(keysQ.data, ['keys', 'items', 'data', 'api_keys']);
  const alerts = asList(alertsQ.data, ['alerts', 'items', 'data', 'events']);
  const rateRows = asList(rateQ.data, ['items', 'data', 'limits', 'rate_limits']);

  const openSecIncidents = incidents.filter(
    (i) =>
      i.status !== 'resolved' &&
      (i.severity === 'critical' || i.severity === 'high' || String(i.vector || '').toLowerCase().includes('auth'))
  );

  const handleScan = async () => {
    try {
      if (typeof (api as any).scanGuardian === 'function') {
        await (api as any).scanGuardian();
        showToast('Security scan requested');
      } else {
        await api.getDeepHealth();
        showToast('Deep health refreshed');
      }
      healthQ.refetch();
      deepQ.refetch();
      alertsQ.refetch();
    } catch (err: any) {
      showToast(`Scan FAILED: ${err?.message || 'backend error'}`);
    }
  };

  const sourceHint =
    link === 'live'
      ? `backend · ${formatAge(lastSyncAt)}`
      : link === 'stale'
        ? `STALE · ${formatAge(lastSyncAt)}`
        : telemetryLabel(link);

  return (
    <PageContainer>
      <div className="elite-security-page space-y-4">
      <div className="elite-page-heading flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-slate-800/80">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2 font-mono">
              <ShieldCheck className="w-5 h-5 text-emerald-400" />
              SECURITY
            </h1>
            <Badge
              variant={
                link === 'live' ? 'success' : link === 'stale' || link === 'degraded' ? 'warning' : 'default'
              }
              liveDot={link === 'live'}
            >
              {link === 'live' ? `LIVE · ${formatAge(lastSyncAt)}` : telemetryLabel(link)}
            </Badge>
          </div>
          <p className="text-xs text-slate-400 font-mono mt-0.5">
            Identity, sessions, keys, alerts — never invents a clean bill of health
          </p>
        </div>
        <Button
          size="sm"
          variant="cyber"
          onClick={handleScan}
          leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
        >
          Refresh / Scan
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-4">
        <StatCard
          label="Failed auths"
          value={displayMetric(failedAuths)}
          delta={sourceHint}
          deltaType={failedAuths.value != null && failedAuths.value > 0 ? 'negative' : 'neutral'}
          icon={<Lock className="w-5 h-5" />}
          live={link === 'live'}
        />
        <StatCard
          label="Active sessions"
          value={displayMetric(activeSessions)}
          delta={sourceHint}
          deltaType="neutral"
          icon={<Users className="w-5 h-5" />}
          live={link === 'live'}
        />
        <StatCard
          label="Privilege alerts"
          value={displayMetric(privilegeAlerts)}
          delta={sourceHint}
          deltaType={privilegeAlerts.value != null && privilegeAlerts.value > 0 ? 'negative' : 'neutral'}
          icon={<AlertTriangle className="w-5 h-5" />}
          glow={privilegeAlerts.value != null && privilegeAlerts.value > 0 ? 'rose' : 'none'}
          live={link === 'live'}
        />
        <StatCard
          label="API keys"
          value={keysQ.isError && !keys.length ? 'UNKNOWN' : keysQ.isLoading && !keys.length ? '—' : String(keys.length)}
          delta={keysQ.isError ? (keys.length ? 'stale snapshot · refresh failed' : 'keys endpoint error') : 'from GET /keys'}
          deltaType="neutral"
          icon={<Key className="w-5 h-5" />}
          live={link === 'live' && !keysQ.isError}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mt-4">
        <Card variant="glass" className="p-4">
          <div className="text-[10px] font-mono uppercase text-slate-500 mb-2">
            Security-related incidents (store)
          </div>
          {openSecIncidents.length === 0 ? (
            <AwaitingTelemetry
              label={incidents.length === 0 && !isLive ? 'No incident data' : 'No open security incidents in store'}
              detail="Not the same as “zero vulnerabilities in the universe”"
              className="border-0 bg-transparent py-8"
            />
          ) : (
            <ul className="space-y-2 font-mono text-[11px]">
              {openSecIncidents.slice(0, 12).map((i) => (
                <li
                  key={i.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-slate-800/80 px-2.5 py-1.5"
                >
                  <span className="text-slate-200 truncate">{i.title}</span>
                  <Badge
                    size="sm"
                    variant={i.severity === 'critical' ? 'error' : i.severity === 'high' ? 'warning' : 'default'}
                  >
                    {i.severity}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card variant="glass" className="p-4">
          <div className="text-[10px] font-mono uppercase text-slate-500 mb-2">
            Alerts ({alertsQ.isError ? (alerts.length ? 'STALE' : 'UNAVAILABLE') : alertsQ.isLoading ? 'LOADING' : alerts.length})
          </div>
          {alertsQ.isLoading && !alerts.length && <AwaitingTelemetry label="Loading alerts" className="border-0 py-8" />}
          {alertsQ.isError && !alerts.length && (
            <AwaitingTelemetry error={alertsQ.error?.message || 'Alerts unreachable'} className="border-0 py-8" />
          )}
          {alertsQ.isError && alerts.length > 0 && <div className="mb-2 text-[10px] text-amber-300">Refresh failed · retained alert records may be stale.</div>}
          {!alertsQ.isLoading && !alertsQ.isError && alerts.length === 0 && (
            <AwaitingTelemetry
              label="No alerts from backend"
              detail="Empty list — not “all clear forever”"
              className="border-0 bg-transparent py-8"
            />
          )}
          {alerts.length > 0 && (
            <ul className="space-y-1.5 max-h-64 overflow-y-auto font-mono text-[11px]">
              {alerts.slice(0, 30).map((a: any, idx: number) => (
                <li
                  key={a.id ?? idx}
                  className="rounded-lg border border-slate-800/80 px-2.5 py-1.5 text-slate-300"
                >
                  <div className="flex justify-between gap-2">
                    <span className="truncate">{a.title ?? a.message ?? a.name ?? a.id ?? 'alert'}</span>
                    <span className="text-slate-600 shrink-0">
                      {a.severity ?? a.level ?? a.status ?? '—'}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card variant="glass" className="p-4 mt-4">
        <div className="text-[10px] font-mono uppercase text-slate-500 mb-2">Rate limits</div>
        {rateQ.isError && !rateRows.length ? (
          <AwaitingTelemetry error={rateQ.error?.message || 'Rate-limit endpoint unreachable'} className="border-0 py-6" />
        ) : rateQ.isLoading && !rateRows.length ? (
          <AwaitingTelemetry label="Loading rate-limit telemetry" className="border-0 py-6" />
        ) : rateRows.length === 0 ? (
          <AwaitingTelemetry label="No rate-limit records reported" detail="An empty response is not interpreted as an unlimited policy." className="border-0 py-6" />
        ) : (
          <div>{rateQ.isError && <div className="mb-2 text-[10px] text-amber-300">Refresh failed · rate-limit evidence is retained and may be stale.</div>}<div className="overflow-x-auto">
            <table className="w-full text-left font-mono text-[11px]">
              <thead>
                <tr className="text-slate-500 border-b border-slate-800">
                  <th className="py-1.5 pr-3">Target</th>
                  <th className="py-1.5 pr-3">Limit</th>
                  <th className="py-1.5">Status</th>
                </tr>
              </thead>
              <tbody>
                {rateRows.slice(0, 20).map((r: any, i: number) => (
                  <tr key={r.id ?? i} className="border-b border-slate-900/80 text-slate-300">
                    <td className="py-1.5 pr-3">{r.name ?? r.target ?? r.key ?? r.id ?? '—'}</td>
                    <td className="py-1.5 pr-3">{r.limit ?? r.max ?? r.rate ?? '—'}</td>
                    <td className="py-1.5">{r.status ?? r.state ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div></div>
        )}
      </Card>
      </div>
    </PageContainer>
  );
}

export default SecurityPage;
