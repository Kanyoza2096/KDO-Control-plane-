import { Card } from '../../components/ui/Card';
import { BarChart } from '../../components/charts/BarChart';
import { Badge } from '../../components/ui/Badge';
import { Activity } from 'lucide-react';
import { useStore } from '../../store/useStore';

export function LoadBalancer() {
  const { switches } = useStore();

  const chartData = switches.map(s => ({
    name: s.gridZone,
    value: s.loadCurrentA,
    color: s.state === 'active' ? '#f59e0b' : '#475569',
  }));

  return (
    <Card className="h-full justify-between">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-amber-400" />
          <h3 className="text-sm font-bold font-mono text-white tracking-wide uppercase">
            Load Current Distribution (Amperes)
          </h3>
        </div>
        <Badge variant="warning" size="sm">
          DYNAMIC SHUNT
        </Badge>
      </div>

      <BarChart
        data={chartData}
        height={220}
        defaultColor="#f59e0b"
      />

      <div className="pt-2 border-t border-slate-800 text-[11px] font-mono text-slate-400 flex items-center justify-between">
        <span>PEAK DRAW: Zone-C0 (Cryo Supercomputing)</span>
        <span className="text-emerald-400 font-semibold">POWER FACTOR: 0.992</span>
      </div>
    </Card>
  );
}
