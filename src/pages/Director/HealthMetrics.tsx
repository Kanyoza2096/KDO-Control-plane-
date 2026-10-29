import { Card } from '../../components/ui/Card';
import { Gauge } from '../../components/charts/Gauge';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { useStore } from '../../store/useStore';
import { Activity } from 'lucide-react';
import { AwaitingTelemetry } from '../../components/ui/AwaitingTelemetry';
import { AwaitingTelemetry } from '../../components/ui/AwaitingTelemetry';

export function HealthMetrics() {
  const { selectedSubsystem, recalibrateSubsystem } = useStore();

  if (!selectedSubsystem) {
    return (
      <Card className="h-full items-center justify-center text-center text-xs font-mono text-slate-500">
        Select a node from the Orbital Map to inspect.
      </Card>
    );
  }

  return (
    <Card className="h-full justify-between" glow="cyan">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-cyan-400" />
          <h3 className="text-sm font-bold font-mono text-white tracking-wide uppercase">
            Subsystem Diagnostics
          </h3>
        </div>
        <Badge variant="cyan" size="sm">
          {selectedSubsystem.code}
        </Badge>
      </div>

      <div className="py-2 flex justify-center">
        {selectedSubsystem.loadPercentage == null ? (
          <AwaitingTelemetry label="Utilization unknown" detail="The backend has not supplied a load percentage for this subsystem." className="w-full border-0 bg-transparent py-10" />
        ) : (
          <Gauge
            value={selectedSubsystem.loadPercentage}
            max={100}
            label="UTILIZATION"
            statusLabel={selectedSubsystem.status.toUpperCase()}
            color={selectedSubsystem.loadPercentage > 80 ? '#f59e0b' : '#06b6d4'}
            size={160}
            strokeWidth={12}
          />
        )}
      </div>

      <div className="space-y-2 pt-2 border-t border-slate-800 text-xs font-mono">
        <div className="flex justify-between items-center text-slate-300">
          <span>OPERATING TEMPERATURE:</span>
          <span className="text-emerald-400 font-bold">{selectedSubsystem.temperatureC == null ? '—' : `${selectedSubsystem.temperatureC}°C`}</span>
        </div>
        <div className="flex justify-between items-center text-slate-300">
          <span>CROSS-ZONE LINKS:</span>
          <span className="text-cyan-400 font-bold">{selectedSubsystem.connections} Active</span>
        </div>
        <div className="flex gap-2 mt-1">
          <Button
            size="sm"
            variant="cyber"
            onClick={() => void recalibrateSubsystem(selectedSubsystem.id).catch(() => undefined)}
            className="flex-1 text-xs"
          >
            Recalibrate
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled
            title="Clock synchronization is not exposed by the backend command contract."
            className="text-xs"
          >
            Clock Sync unavailable
          </Button>
        </div>
      </div>
    </Card>
  );
}
