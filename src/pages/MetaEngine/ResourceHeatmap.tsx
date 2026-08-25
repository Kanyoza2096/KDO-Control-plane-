import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Flame } from 'lucide-react';

const CPU_CORES = Array.from({ length: 24 }, (_, i) => ({
  core: `C-${String(i).padStart(2, '0')}`,
  load: Math.floor(20 + Math.sin(i) * 30 + (i % 3 === 0 ? 35 : 10)),
}));

export function ResourceHeatmap() {
  return (
    <Card className="h-full justify-between">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <Flame className="w-4 h-4 text-rose-400" />
          <h3 className="text-sm font-bold font-mono text-white tracking-wide uppercase">
            24-Core Thermal &amp; Utilization Heatmap
          </h3>
        </div>
        <Badge variant="cyan" size="sm">
          SMT ACTIVE
        </Badge>
      </div>

      <div className="grid grid-cols-6 gap-1.5 my-1">
        {CPU_CORES.map((core) => {
          const isHot = core.load > 75;
          const isWarm = core.load > 45;
          return (
            <div
              key={core.core}
              className={`p-2 rounded-lg border text-center font-mono text-[10px] transition-colors ${
                isHot
                  ? 'bg-rose-500/20 border-rose-500/40 text-rose-300'
                  : isWarm
                  ? 'bg-amber-500/15 border-amber-500/30 text-amber-300'
                  : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-300'
              }`}
            >
              <div className="text-slate-400">{core.core}</div>
              <div className="font-bold tabular-nums mt-0.5">{core.load}%</div>
            </div>
          );
        })}
      </div>

      <div className="pt-2 border-t border-slate-800 text-[11px] font-mono text-slate-400 flex items-center justify-between">
        <span>AVG LOAD: 49.2%</span>
        <span className="text-emerald-400 font-semibold">ALL CORES WITHIN THERMAL TJMAX</span>
      </div>
    </Card>
  );
}
