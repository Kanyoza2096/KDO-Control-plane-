import { Card } from '../../components/ui/Card';
import { Sliders } from 'lucide-react';

interface StagnationThresholdsProps {
  maxIdleSec: number;
  setMaxIdleSec: (n: number) => void;
  maxWriteLagMs: number;
  setMaxWriteLagMs: (n: number) => void;
}

export function StagnationThresholds({
  maxIdleSec,
  setMaxIdleSec,
  maxWriteLagMs,
  setMaxWriteLagMs,
}: StagnationThresholdsProps) {
  return (
    <Card variant="glass" className="p-4 space-y-3 font-mono text-xs">
      <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200 flex items-center gap-2 border-b border-white/5 pb-2">
        <Sliders className="w-4 h-4 text-cyan-400" />
        Stagnation Trigger Thresholds
      </h2>

      <div className="space-y-3">
        <div>
          <div className="flex justify-between text-slate-400 mb-1">
            <span>Subsystem Max Idle Duration</span>
            <span className="text-cyan-400 font-bold">{maxIdleSec}s</span>
          </div>
          <input
            type="range"
            min="10"
            max="120"
            step="5"
            value={maxIdleSec}
            onChange={(e) => setMaxIdleSec(parseInt(e.target.value))}
            className="w-full accent-cyan-500"
          />
        </div>

        <div>
          <div className="flex justify-between text-slate-400 mb-1">
            <span>Table Commit Write Lag Limit</span>
            <span className="text-cyan-400 font-bold">{maxWriteLagMs}ms</span>
          </div>
          <input
            type="range"
            min="50"
            max="1000"
            step="25"
            value={maxWriteLagMs}
            onChange={(e) => setMaxWriteLagMs(parseInt(e.target.value))}
            className="w-full accent-cyan-500"
          />
        </div>
      </div>
    </Card>
  );
}
