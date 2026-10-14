import { StatCard } from '../../components/ui/StatCard';
import { Users, Workflow, Activity, AlertOctagon } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { displayMetric as displayRaw, formatUptime } from '../../utils/formatters';
import {
  deriveTelemetryLink,
  displayMetric,
  formatAge,
  makeObserved,
  makeUnknown,
  observeNumber,
} from '../../lib/observability';
import type { ObservedMetric } from '../../types';

/**
 * Mission Control stat row — pure projector with explicit source/age.
 * Missing backend values render as "—", never invented percentages.
 */
export function DashboardStats() {
  const workflows = useStore((s) => s.workflows);
  const incidents = useStore((s) => s.incidents);
  const stats = useStore((s) => s.stats);
  const systemResources = useStore((s) => s.systemResources);
  const backendConfig = useStore((s) => s.backendConfig);
  const isLive = useStore((s) => s.isUsingLiveBackendData);
  const lastSyncAt = useStore((s) => s.lastSyncAt);
  const wsConnected = useStore((s) => s.wsConnected);

  const link = deriveTelemetryLink({
    isConnected: Boolean(wsConnected ?? isLive),
    isUsingLiveBackendData: isLive,
    lastSyncAt,
  });

  const source = isLive ? 'backend' : 'none';
  const ageLabel = lastSyncAt ? formatAge(lastSyncAt) : 'never';

  const apiCalls: ObservedMetric<number> = observeNumber(stats?.apiCalls, source);
  const posts: ObservedMetric<number> = observeNumber(stats?.postsPublished, source);
  const messages: ObservedMetric<number> = observeNumber(stats?.messagesToday, source);
  const uptimeSec: ObservedMetric<number> = observeNumber(
    backendConfig?.uptime_seconds,
    source
  );
  const cpu: ObservedMetric<number> = observeNumber(systemResources?.cpu_percent, source);
  const mem: ObservedMetric<number> = observeNumber(systemResources?.memory_percent, source);

  const activeWf = workflows.filter((w) => w.status === 'running').length;
  const wfTotal = workflows.length;
  const criticalIncidents = incidents.filter(
    (i) => i.severity === 'critical' && i.status !== 'resolved'
  ).length;

  const pressureValue =
    cpu.value != null && mem.value != null ? Math.max(cpu.value, mem.value) : null;
  const pressure: ObservedMetric<number> =
    pressureValue != null
      ? makeObserved(pressureValue, source, { observedAt: lastSyncAt ?? undefined })
      : makeUnknown();

  const liveDot = link === 'live';
  const sourceHint =
    link === 'live'
      ? `backend · ${ageLabel}`
      : link === 'stale'
        ? `STALE · ${ageLabel}`
        : link === 'disconnected'
          ? 'BACKEND DISCONNECTED'
          : 'awaiting telemetry';

  return (
    <>
      <StatCard
        label="API Events Today"
        value={displayMetric(apiCalls, { digits: 0 })}
        delta={sourceHint}
        deltaType="neutral"
        icon={<Users className="w-5 h-5" />}
        subtext={
          apiCalls.value != null
            ? `Posts ${displayMetric(posts)} · Msgs ${displayMetric(messages)}`
            : 'No counters yet'
        }
        live={liveDot}
      />

      <StatCard
        label="Active Workflows"
        value={
          wfTotal > 0
            ? `${activeWf} / ${wfTotal}`
            : isLive
              ? '0 / 0'
              : '—'
        }
        delta={
          wfTotal > 0
            ? `${activeWf} running`
            : isLive
              ? 'none reported'
              : sourceHint
        }
        deltaType={activeWf > 0 ? 'positive' : 'neutral'}
        icon={<Workflow className="w-5 h-5" />}
        subtext="backend workflow list"
        glow={activeWf > 0 ? 'cyan' : 'none'}
        live={liveDot && wfTotal > 0}
      />

      <StatCard
        label="System Uptime"
        value={uptimeSec.value != null ? formatUptime(uptimeSec.value) : '—'}
        delta={sourceHint}
        deltaType="neutral"
        icon={<Activity className="w-5 h-5" />}
        subtext={
          pressure.value != null
            ? `CPU ${displayRaw(cpu.value, { suffix: '%' })} · MEM ${displayRaw(mem.value, { suffix: '%' })}`
            : 'resource metrics absent'
        }
        live={liveDot}
      />

      <StatCard
        label="Critical Incidents"
        value={isLive || incidents.length > 0 ? String(criticalIncidents) : '—'}
        delta={
          criticalIncidents > 0
            ? 'requires attention'
            : isLive
              ? 'none open'
              : sourceHint
        }
        deltaType={criticalIncidents > 0 ? 'negative' : 'neutral'}
        icon={<AlertOctagon className="w-5 h-5" />}
        subtext="from incident store"
        glow={criticalIncidents > 0 ? 'rose' : 'none'}
        live={liveDot}
      />
    </>
  );
}
