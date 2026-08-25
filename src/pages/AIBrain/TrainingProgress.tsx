import { Card } from '../../components/ui/Card';
import { LineChart } from '../../components/charts/LineChart';
import { Badge } from '../../components/ui/Badge';
import { Activity } from 'lucide-react';

const LOSS_DATA = [
  { name: '100k', value: 0.142, benchmark: 0.180 },
  { name: '200k', value: 0.098, benchmark: 0.120 },
  { name: '300k', value: 0.064, benchmark: 0.080 },
  { name: '400k', value: 0.049, benchmark: 0.060 },
  { name: '500k', value: 0.041, benchmark: 0.050 },
  { name: '600k', value: 0.038, benchmark: 0.045 },
];

export function TrainingProgress() {
  return (
    <Card className="h-full justify-between">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-violet-400" />
          <h3 className="text-sm font-bold font-mono text-white tracking-wide uppercase">
            Cross-Entropy Alignment Loss
          </h3>
        </div>
        <Badge variant="success" size="sm">
          CONVERGED
        </Badge>
      </div>

      <LineChart
        data={LOSS_DATA}
        height={220}
        color="#a855f7"
        benchmarkKey="benchmark"
      />

      <div className="pt-2 border-t border-slate-800 text-[11px] font-mono text-slate-400 flex items-center justify-between">
        <span>LEARNING RATE: 1.4e-5 (Cosine Decay)</span>
        <span className="text-emerald-400 font-semibold">ZERO DRIFT</span>
      </div>
    </Card>
  );
}
