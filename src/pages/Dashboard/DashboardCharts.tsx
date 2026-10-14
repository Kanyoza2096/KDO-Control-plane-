import { Card } from '../../components/ui/Card';
import { AreaChart } from '../../components/charts/AreaChart';
import { Badge } from '../../components/ui/Badge';
import { Activity } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { AwaitingTelemetry } from '../../components/ui/AwaitingTelemetry';

/**
 * Pure projector — series built only from live samples collected while linked.
 */
export function DashboardCharts() {
  const isUsingLiveBackendData = useStore((s) => s.isUsingLiveBackendData);
  const stats = useStore((s) => s.stats);
  const systemResources = useStore((s) => s.systemResources);
  const backendConfig = useStore((s) => s.backendConfig);
  const history = useStore((s) => (s as any).metricsHistory as Array<any> | undefined) || [];

  const points = history.map((h) => ({
    name: h.t,
    value: h.apiCalls,
    secondary: h.posts,
  }));

  return (
    <Card className="h-full justify-between">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-cyan-400" />
          <h3 className="text-sm font-bold font-mono text-white tracking-wide uppercase">
            Live counter history
          </h3>
        </div>
        <Badge
          variant={isUsingLiveBackendData ? 'success' : 'secondary'}
          size="sm"
          liveDot={isUsingLiveBackendData}
        >
          {isUsingLiveBackendData ? `${points.length} samples` : 'NO LINK'}
        </Badge>
      </div>

      {points.length >= 2 ? (
        <AreaChart data={points} height={220} />
      ) : (
        <AwaitingTelemetry
          label="Collecting live samples…"
          detail="History builds from /dashboard/live polls (no synthetic series)"
          className="h-[220px]"
        />
      )}

      <div className="pt-2 border-t border-slate-800 text-[11px] font-mono text-slate-400 flex flex-wrap gap-4">
        <span>API events: {isUsingLiveBackendData ? stats.apiCalls : '—'}</span>
        <span>Posts: {isUsingLiveBackendData ? stats.postsPublished : '—'}</span>
        <span>Msgs: {isUsingLiveBackendData ? stats.messagesToday : '—'}</span>
        <span>
          CPU:{' '}
          {systemResources.cpu_percent ? `${systemResources.cpu_percent.toFixed(0)}%` : '—'}
        </span>
        <span>
          uptime:{' '}
          {backendConfig?.uptime_seconds != null
            ? `${Math.floor(backendConfig.uptime_seconds)}s`
            : '—'}
        </span>
      </div>
    </Card>
  );
}
