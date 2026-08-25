import { Card } from '../../components/ui/Card';
import { BarChart2 } from 'lucide-react';

export function LatencyPercentilesChart() {
  const points = [32, 45, 60, 42, 78, 92, 65, 84, 110, 88, 70, 95, 120, 98, 85, 105, 76, 89, 130, 94, 82, 100, 115, 80];

  return (
    <Card variant="glass" className="p-4 space-y-3 font-mono text-xs">
      <div className="flex items-center justify-between pb-2 border-b border-white/5">
        <h2 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-200 flex items-center gap-2">
          <BarChart2 className="w-4 h-4 text-cyan-400" />
          Ingress Traffic & Latency Percentiles (p50 / p95 / p99)
        </h2>
        <span className="text-[11px] font-mono text-cyan-400">eBPF Kernel Socket Monitor</span>
      </div>

      <div className="h-32 flex items-end gap-1.5 pt-4 px-2">
        {points.map((h, i) => (
          <div key={i} className="flex-1 flex flex-col items-center gap-1 group relative">
            <div
              style={{ height: `${h}px` }}
              className="w-full bg-cyan-500/20 hover:bg-cyan-400/60 rounded-t-sm transition-all border-t border-cyan-400/40"
            />
            <span className="text-[9px] font-mono text-slate-300 opacity-0 group-hover:opacity-100 transition-opacity absolute -top-5">
              {h}ms
            </span>
          </div>
        ))}
      </div>
    </Card>
  );
}
