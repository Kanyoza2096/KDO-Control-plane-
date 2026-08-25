import { Card } from '../../components/ui/Card';
import { LineChart } from '../../components/charts/LineChart';
import { Badge } from '../../components/ui/Badge';
import { Cpu } from 'lucide-react';

const BOTTLENECK_DATA = [
  { name: '10s', value: 12, benchmark: 20 },
  { name: '20s', value: 18, benchmark: 20 },
  { name: '30s', value: 15, benchmark: 20 },
  { name: '40s', value: 28, benchmark: 20 },
  { name: '50s', value: 14, benchmark: 20 },
  { name: '60s', value: 11, benchmark: 20 },
];

export function BottleneckDetection() {
  return (
    <Card className="h-full justify-between">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <Cpu className="w-4 h-4 text-rose-400" />
          <h3 className="text-sm font-bold font-mono text-white tracking-wide uppercase">
            NUMA Lock Contention (μs)
          </h3>
        </div>
        <Badge variant="success" size="sm">
          NOMINAL
        </Badge>
      </div>

      <LineChart
        data={BOTTLENECK_DATA}
        height={220}
        color="#f43f5e"
        benchmarkKey="benchmark"
      />

      <div className="pt-2 border-t border-slate-800 text-[11px] font-mono text-slate-400 flex items-center justify-between">
        <span>MAX THRESHOLD: 20μs</span>
        <span className="text-emerald-400 font-semibold">AVERAGE: 14.6μs</span>
      </div>
    </Card>
  );
}
