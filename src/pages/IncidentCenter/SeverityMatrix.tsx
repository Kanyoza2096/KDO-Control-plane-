import { Card } from '../../components/ui/Card';
import { DonutChart } from '../../components/charts/DonutChart';
import { Badge } from '../../components/ui/Badge';
import { ShieldAlert } from 'lucide-react';

const SEVERITY_DATA = [
  { name: 'Low Risk', value: 68, color: '#10b981' },
  { name: 'Medium', value: 22, color: '#f59e0b' },
  { name: 'High', value: 8, color: '#f97316' },
  { name: 'Critical', value: 2, color: '#f43f5e' },
];

export function SeverityMatrix() {
  return (
    <Card className="h-full justify-between">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 text-orange-400" />
          <h3 className="text-sm font-bold font-mono text-white tracking-wide uppercase">
            Incident Severity Breakdown
          </h3>
        </div>
        <Badge variant="cyan" size="sm">
          MONTHLY
        </Badge>
      </div>

      <DonutChart
        data={SEVERITY_DATA}
        height={180}
        innerRadius={48}
        outerRadius={68}
        centerText="90%"
        centerSubtext="LOW/MED"
      />

      <div className="grid grid-cols-2 gap-1.5 pt-2 border-t border-slate-800 text-[11px] font-mono text-slate-300">
        {SEVERITY_DATA.map((item, idx) => (
          <div key={idx} className="flex items-center justify-between px-2 py-1 rounded bg-slate-900/60">
            <span className="flex items-center gap-1.5 truncate text-slate-400">
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: item.color }} />
              {item.name}
            </span>
            <span className="font-bold text-white tabular-nums">{item.value}%</span>
          </div>
        ))}
      </div>
    </Card>
  );
}
