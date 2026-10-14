import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { useStore } from '../../store/useStore';
import { Sparkles, RefreshCw } from 'lucide-react';
import { api } from '../../lib/apiClient';
import {
  deriveTelemetryLink,
  formatAge,
  normalizeHealth,
  telemetryLabel,
} from '../../lib/observability';
import type { HealthStatus, TelemetryLinkState } from '../../types';

function statusBadgeVariant(
  link: TelemetryLinkState,
  health: HealthStatus
): 'success' | 'warning' | 'error' | 'cyan' | 'default' {
  if (link === 'disconnected' || link === 'unknown') return 'default';
  if (link === 'stale' || link === 'degraded') return 'warning';
  if (health === 'critical' || health === 'unhealthy' || health === 'offline') return 'error';
  if (health === 'degraded' || health === 'warning') return 'warning';
  if (health === 'healthy') return 'success';
  return 'cyan';
}

export function DashboardHeader() {
  const systemStatus = useStore((s) => s.systemStatus);
  const isLive = useStore((s) => s.isUsingLiveBackendData);
  const lastSyncAt = useStore((s) => s.lastSyncAt);
  const wsConnected = useStore((s) => s.wsConnected);
  const showToast = useStore((s) => s.showToast);
  const setCommandPaletteOpen = useStore((s) => s.setCommandPaletteOpen);
  const setIsUsingLiveBackendData = useStore((s) => s.setIsUsingLiveBackendData);
  const setLastSyncAt = useStore((s) => s.setLastSyncAt);
  const updateLiveStats = useStore((s) => s.updateLiveStats);

  const link = deriveTelemetryLink({
    isConnected: Boolean(wsConnected ?? isLive),
    isUsingLiveBackendData: isLive,
    lastSyncAt,
  });

  const health = normalizeHealth(
    systemStatus === 'operational' ? 'healthy' : systemStatus
  );

  const handleRefresh = async () => {
    try {
      const payload = await api.getDashboardLive();
      if (payload) {
        updateLiveStats(payload.raw ?? payload);
        setIsUsingLiveBackendData(true);
        setLastSyncAt(new Date().toISOString());
        showToast('Telemetry refreshed from backend');
      } else {
        showToast('Backend returned empty dashboard payload');
      }
    } catch (err: any) {
      showToast(`Refresh failed: ${err?.message || 'backend unreachable'}`);
    }
  };

  const badgeVariant = statusBadgeVariant(link, health);
  const badgeLabel =
    link === 'live' ? `LIVE · ${formatAge(lastSyncAt)}` : telemetryLabel(link);

  return (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-800/80">
      <div>
        <div className="flex items-center gap-2.5 flex-wrap">
          <h1 className="text-xl md:text-2xl font-bold tracking-tight text-white font-mono">
            MISSION CONTROL
          </h1>
          <Badge variant={badgeVariant} liveDot={link === 'live'}>
            {badgeLabel}
          </Badge>
          {health !== 'unknown' && link === 'live' && (
            <Badge variant={badgeVariant} size="sm">
              {String(health).toUpperCase()}
            </Badge>
          )}
        </div>
        <p className="text-xs text-slate-400 font-mono mt-0.5">
          Owner cockpit — observe · govern · command. Never invents health.
        </p>
      </div>

      <div className="flex items-center gap-2.5">
        <Button
          variant="outline"
          size="sm"
          onClick={() => setCommandPaletteOpen(true)}
          leftIcon={<Sparkles className="w-3.5 h-3.5 text-sky-400" />}
          className="text-xs font-mono"
        >
          Command Palette
        </Button>
        <Button
          variant="cyber"
          size="sm"
          onClick={handleRefresh}
          leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
          className="text-xs"
        >
          Refresh Telemetry
        </Button>
      </div>
    </div>
  );
}
