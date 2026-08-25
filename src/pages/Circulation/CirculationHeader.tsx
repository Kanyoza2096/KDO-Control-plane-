import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Activity, ShieldCheck, RefreshCw } from 'lucide-react';

interface CirculationHeaderProps {
  onAutoHeal: () => void;
  isHealing: boolean;
  hasBlockages: boolean;
}

export function CirculationHeader({ onAutoHeal, isHealing, hasBlockages }: CirculationHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2 font-mono">
          <Activity className="w-5 h-5 text-emerald-400 animate-pulse" />
          SYSTEM CIRCULATION MONITOR
        </h1>
        <p className="text-xs text-slate-400 font-mono mt-0.5">
          Real-time event bus throughput, database commit flow, and autonomous blockage self-healing
        </p>
      </div>

      <div className="flex items-center gap-3">
        <Badge variant={hasBlockages ? 'warning' : 'success'} size="md">
          {hasBlockages ? '1 ACTIVE BLOCKAGE' : 'CIRCULATION OPTIMAL'}
        </Badge>
        <Button
          onClick={onAutoHeal}
          disabled={isHealing}
          variant="primary"
          icon={isHealing ? <RefreshCw className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
        >
          {isHealing ? 'Executing Auto-Heal...' : 'Trigger Auto-Heal'}
        </Button>
      </div>
    </div>
  );
}
