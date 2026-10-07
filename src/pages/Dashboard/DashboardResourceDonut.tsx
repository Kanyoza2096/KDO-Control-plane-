import { Card } from '../../components/ui/Card';
import { DonutChart } from '../../components/charts/DonutChart';
import { Badge } from '../../components/ui/Badge';
import { useStore } from '../../store/useStore';
import { AwaitingTelemetry } from '../../components/ui/AwaitingTelemetry';

/**
 * Pure projector — CPU / Mem / Disk from systemResources only.
 */
export function DashboardResourceDonut() {
  const { systemResources, isUsingLiveBackendData } = useStore();
  const { cpu_percent, memory_percent, disk_percent } = systemResources;

  const has =
    isUsingLiveBackendData &&
    (cpu_percent > 0 || memory_percent > 0 || disk_percent > 0);

  const data = has
    ? [
        { name: 'CPU', value: Math.max(cpu_percent, 0.1), color: '#06b6d4' },
        { name: 'Memory', value: Math.max(memory_percent, 0.1), color: '#a78bfa' },
        { name: 'Disk', value: Math.max(disk_percent, 0.1), color: '#34d399' },
      ]
    : [];

  return (
    <Card className="h-full justify-between">
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-sm font-bold font-mono text-white tracking-wide uppercase">
          Resource pressure
        </h3>
        <Badge variant={has ? 'cyan' : 'secondary'} size="sm">
          {has ? 'LIVE' : 'NO DATA'}
        </Badge>
      </div>

      {has ? (
        <DonutChart
          data={data}
          height={180}
          innerRadius={48}
          outerRadius={68}
          centerText={`${Math.max(cpu_percent, memory_percent, disk_percent).toFixed(0)}%`}
          centerSubtext="PEAK"
        />
      ) : (
        <AwaitingTelemetry
          className="h-[180px]"
          label="No resource metrics"
          detail="Filled from metrics.resources on /dashboard/live"
        />
      )}

      <div className="grid grid-cols-3 gap-1.5 pt-2 border-t border-slate-800 text-[11px] font-mono text-slate-300">
        {[
          ['CPU', cpu_percent],
          ['Mem', memory_percent],
          ['Disk', disk_percent],
        ].map(([name, val]) => (
          <div key={name as string} className="px-2 py-1 rounded bg-slate-900/60 text-center">
            <div className="text-slate-500">{name}</div>
            <div>{isUsingLiveBackendData && (val as number) != null ? `${(val as number).toFixed(0)}%` : '—'}</div>
          </div>
        ))}
      </div>
    </Card>
  );
}
