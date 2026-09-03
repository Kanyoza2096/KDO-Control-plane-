import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { useStore } from '../../store/useStore';
import { api } from '../../lib/apiClient';
import { Radio, RefreshCw } from 'lucide-react';
import {
  deriveTelemetryLink,
  formatAge,
  telemetryLabel,
} from '../../lib/observability';
import { getTelemetryMode } from '../../lib/featureFlags';

export function DirectorHeader() {
  const showToast = useStore((s) => s.showToast);
  const setSubsystems = useStore((s) => s.setSubsystems);
  const isLive = useStore((s) => s.isUsingLiveBackendData);
  const lastSyncAt = useStore((s) => s.lastSyncAt);
  const wsConnected = useStore((s) => s.wsConnected);
  const subsystems = useStore((s) => s.subsystems);

  const link = deriveTelemetryLink({
    isConnected: Boolean(wsConnected ?? isLive),
    isUsingLiveBackendData: isLive,
    lastSyncAt,
    forceDemo: getTelemetryMode() === 'demo',
  });

  const handleRefresh = async () => {
    try {
      const [status, tasks, briefing] = await Promise.allSettled([
        api.getDirectorStatus(),
        api.getDirectorTasks(),
        api.getDirectorBriefing(),
      ]);
      if (status.status === 'fulfilled' && status.value) {
        const nodes =
          (status.value as any)?.subsystems ||
          (status.value as any)?.nodes ||
          (status.value as any)?.components ||
          [];
        if (Array.isArray(nodes) && nodes.length) {
          setSubsystems(
            nodes.map((n: any, i: number) => ({
              id: String(n.id ?? n.name ?? i),
              name: String(n.name ?? n.id ?? `node-${i}`),
              code: String(n.code ?? n.kind ?? n.type ?? ''),
              orbitRadius: Number(n.orbitRadius ?? 40 + i * 12),
              speed: Number(n.speed ?? 1),
              status: (n.status ?? 'unknown') as any,
              loadPercentage:
                typeof n.loadPercentage === 'number'
                  ? n.loadPercentage
                  : typeof n.load === 'number'
                    ? n.load
                    : null,
              temperatureC:
                typeof n.temperatureC === 'number'
                  ? n.temperatureC
                  : typeof n.temp === 'number'
                    ? n.temp
                    : null,
              connections:
                typeof n.connections === 'number' ? n.connections : null,
              health: typeof n.health === 'number' ? n.health : null,
              latencyMs:
                typeof n.latencyMs === 'number'
                  ? n.latencyMs
                  : typeof n.latency_ms === 'number'
                    ? n.latency_ms
                    : null,
            }))
          );
        }
      }
      const taskCount =
        tasks.status === 'fulfilled'
          ? Array.isArray(tasks.value)
            ? tasks.value.length
            : (tasks.value as any)?.tasks?.length ?? (tasks.value as any)?.items?.length ?? 0
          : 0;
      showToast(
        `Director refreshed — ${subsystems.length || '—'} subsystems · ${taskCount} tasks` +
          (briefing.status === 'fulfilled' ? ' · briefing ok' : '')
      );
    } catch (err: any) {
      showToast(`Director refresh FAILED: ${err?.message || 'error'}`);
    }
  };

  return (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-800/80">
      <div>
        <div className="flex items-center gap-2.5 flex-wrap">
          <h1 className="text-xl md:text-2xl font-bold tracking-tight text-white font-mono flex items-center gap-2">
            <Radio className="w-6 h-6 text-cyan-400" />
            DIRECTOR
          </h1>
          <Badge
            variant={
              link === 'live'
                ? 'success'
                : link === 'stale' || link === 'degraded'
                  ? 'warning'
                  : link === 'demo'
                    ? 'purple'
                    : 'default'
            }
            liveDot={link === 'live'}
          >
            {link === 'live' ? `LIVE · ${formatAge(lastSyncAt)}` : telemetryLabel(link)}
          </Badge>
          <Badge variant="cyan" size="sm">
            {subsystems.length ? `${subsystems.length} subsystems` : '— subsystems'}
          </Badge>
        </div>
        <p className="text-xs text-slate-400 font-mono mt-0.5">
          Executive brain — status, tasks, briefing from backend
        </p>
      </div>

      <div className="flex items-center gap-2.5">
        <Button
          variant="cyber"
          size="sm"
          onClick={handleRefresh}
          leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
          className="text-xs font-mono"
        >
          Refresh Director
        </Button>
      </div>
    </div>
  );
}
