import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { CircuitBreaker } from './types';
import { ShieldAlert, Power } from 'lucide-react';

interface CircuitBreakersGridProps {
  breakers: CircuitBreaker[];
  onToggleBreaker: (id: string) => void;
}

export function CircuitBreakersGrid({ breakers, onToggleBreaker }: CircuitBreakersGridProps) {
  return (
    <Card variant="glass" className="p-4 space-y-3 font-mono text-xs">
      <div className="flex items-center justify-between pb-2 border-b border-white/5">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200 flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 text-amber-400" />
          Autonomous Circuit Breaker States
        </h2>
        <Badge variant="cyan" size="sm">
          {breakers.filter((b) => b.status === 'CLOSED').length}/{breakers.length} ARMED
        </Badge>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {breakers.map((cb) => (
          <div
            key={cb.id}
            className="p-3.5 rounded-xl bg-slate-950/80 border border-white/10 flex items-center justify-between gap-3"
          >
            <div className="space-y-1">
              <div className="font-bold text-slate-100">{cb.name}</div>
              <div className="text-[10px] text-slate-400">Threshold: {cb.threshold}</div>
              <div className="text-[10px] text-slate-500">Trip Count: {cb.tripCount}</div>
            </div>

            <div className="flex flex-col items-end gap-2">
              <Badge
                variant={cb.status === 'CLOSED' ? 'success' : cb.status === 'HALF_OPEN' ? 'warning' : 'rose'}
                size="sm"
              >
                {cb.status}
              </Badge>
              <Button
                onClick={() => onToggleBreaker(cb.id)}
                variant="outline"
                size="sm"
                icon={<Power className="w-3.5 h-3.5 text-cyan-400" />}
              >
                Reset Breaker
              </Button>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
