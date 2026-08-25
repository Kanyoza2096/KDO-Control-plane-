import { StatCard } from '../../components/ui/StatCard';
import { Users, Workflow, Activity, AlertOctagon } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { displayMetric, formatUptime } from '../../utils/formatters';

/**
 * Pure projector — every number comes from the Kanyoza backend via the store.
 * No hardcoded sessions, uptime %, or error rates.
 */
export function DashboardStats() {
  const {
    workflows,
    incidents,
    stats,
    systemResources,
    backendConfig,
    isUsingLiveBackendData,
  } = useStore();

  const activeWfCount = workflows.filter((w) => w.status === 'running').length;
  const criticalIncidents = incidents.filter(
    (i) => i.severity === 'critical' && i.status !== 'resolved'
  ).length;

  const uptimeSec = backendConfig?.uptime_seconds as number | undefined;
  const apiCalls = stats?.apiCalls;
  const postsPublished = stats?.postsPublished;
  const messagesToday = stats?.messagesToday;

  // Resource pressure as a simple proxy for "error/pressure" when no dedicated error rate is published
  const cpu = systemResources?.cpu_percent;
  const mem = systemResources?.memory_percent;
  const pressure =
    cpu != null && mem != null ? Math.max(cpu, mem) : null;

  const live = isUsingLiveBackendData;

  return (
    <>
      <StatCard
        label="API Events Today"
        value={live ? displayMetric(apiCalls, { compact: true }) : '—'}
        delta={live ? 'from backend counters' : 'awaiting telemetry'}
        deltaType={live ? 'neutral' : 'neutral'}
        icon={<Users className="w-5 h-5" />}
        subtext={live ? `Posts ${displayMetric(postsPublished)} · Msgs ${displayMetric(messagesToday)}` : 'No live link'}
        live={live}
      />

      <StatCard
        label="Active Workflows"
        value={
          workflows.length > 0
            ? `${activeWfCount} / ${workflows.length}`
            : live
              ? '0 / 0'
              : '—'
        }
        delta={
          workflows.length > 0
            ? `${activeWfCount} running`
            : live
              ? 'none reported'
              : 'awaiting telemetry'
        }
        deltaType={activeWfCount > 0 ? 'positive' : 'neutral'}
        icon={<Workflow className="w-5 h-5" />}
        subtext="backend workflow list"
        glow={activeWfCount > 0 ? 'cyan' : 'none'}
        live={live}
      />

      <StatCard
        label="System Uptime"
        value={live ? formatUptime(uptimeSec) : '—'}
        delta={live && uptimeSec != null ? `${Math.floor(uptimeSec)}s total` : 'awaiting telemetry'}
        deltaType="neutral"
        icon={<Activity className="w-5 h-5" />}
        subtext="from /dashboard/live"
        glow={live && uptimeSec != null && uptimeSec > 0 ? 'emerald' : 'none'}
        live={live}
      />

      <StatCard
        label="Resource Pressure"
        value={
          live && pressure != null
            ? `${pressure.toFixed(1)}%`
            : live
              ? '—'
              : '—'
        }
        delta={
          criticalIncidents > 0
            ? `${criticalIncidents} critical incident${criticalIncidents === 1 ? '' : 's'}`
            : live
              ? 'CPU/Mem max'
              : 'awaiting telemetry'
        }
        deltaType={criticalIncidents > 0 || (pressure != null && pressure > 85) ? 'negative' : 'neutral'}
        icon={<AlertOctagon className="w-5 h-5" />}
        subtext={
          cpu != null && mem != null
            ? `CPU ${cpu.toFixed(0)}% · Mem ${mem.toFixed(0)}%`
            : 'metrics.resources'
        }
        glow={criticalIncidents > 0 || (pressure != null && pressure > 85) ? 'rose' : 'none'}
        live={live}
      />
    </>
  );
}
