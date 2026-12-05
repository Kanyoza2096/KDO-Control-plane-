import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { AwaitingTelemetry } from '../../components/ui/AwaitingTelemetry';
import { EngagementBaseline } from './types';
import { BarChart3 } from 'lucide-react';

interface EngagementBaselinesProps {
  baselines: EngagementBaseline[];
}

export function EngagementBaselines({ baselines }: EngagementBaselinesProps) {
  return (
    <Card variant="glass" className="p-4 space-y-3 font-mono text-xs">
      <div className="flex items-center justify-between pb-2 border-b border-white/5">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200 flex items-center gap-2">
          <BarChart3 className="w-4 h-4 text-cyan-400" />
          Engagement Performance vs. Baselines
        </h2>
        <Badge variant="cyan" size="sm">
          {baselines.length} BENCHMARKS
        </Badge>
      </div>

      {!baselines.length ? (
        <AwaitingTelemetry
          label="No engagement baselines observed"
          detail="The backend has not supplied baseline records for this workspace. No benchmark, current value or trend is inferred locally."
        />
      ) : (
        <div className="space-y-2">
          {baselines.map((b, i) => (
            <div
              key={i}
              className="p-3 rounded-xl bg-slate-950/60 border border-white/5 flex items-center justify-between text-[11px]"
            >
              <div className="space-y-0.5">
                <div className="font-bold text-slate-200">{b.metric}</div>
                <div className="text-[10px] text-slate-400">
                  Baseline: <span className="text-slate-300">{b.baselineValue}</span> | Current:{' '}
                  <span className="text-cyan-300 font-bold">{b.currentValue}</span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-300">{b.variance}</span>
                <Badge variant={b.status === 'above' ? 'success' : b.status === 'unknown' ? 'secondary' : 'warning'} size="sm">
                  {b.status.toUpperCase()}
                </Badge>
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
