import { Badge } from '../../components/ui/Badge';
import { Radio, RefreshCw } from 'lucide-react';

interface PulseHeaderProps {
  overallStatus: 'nominal' | 'stagnated' | 'warning';
}

export function PulseHeader({ overallStatus }: PulseHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2 font-mono">
          <Radio className="w-5 h-5 text-cyan-400 animate-pulse" />
          UNIVERSAL PULSE MONITOR
        </h1>
        <p className="text-xs text-slate-400 font-mono mt-0.5">
          Real-time table write cadence, subsystem stagnation detection, and pulse alert feeds
        </p>
      </div>

      <Badge variant={overallStatus === 'nominal' ? 'cyan' : 'warning'} size="md">
        PULSE: {overallStatus.toUpperCase()}
      </Badge>
    </div>
  );
}
