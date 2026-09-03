import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Activity, GitCommit, CheckCircle2 } from 'lucide-react';

export function DAGLatencyChart() {
  const steps = [
    { name: 'Schema Validation', duration: '120ms', status: 'pass' },
    { name: 'eBPF Direct Filter', duration: '8ms', status: 'pass' },
    { name: 'Vector Cosine Search', duration: '340ms', status: 'pass' },
    { name: 'ECDSA Ring Signing', duration: '45ms', status: 'pass' },
    { name: 'Multi-Region Sync', duration: '820ms', status: 'pass' },
  ];

  return (
    <Card variant="glass" className="p-4 space-y-3 font-mono text-xs">
      <div className="flex items-center justify-between border-b border-white/5 pb-2">
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-cyan-400" />
          <span className="font-bold text-slate-200 uppercase tracking-wider">
            Step Latency Decomposition
          </span>
        </div>
        <Badge variant="emerald" size="sm">
          OPTIMAL
        </Badge>
      </div>

      <div className="space-y-2">
        {steps.map((st, idx) => (
          <div key={idx} className="p-2 rounded-lg bg-slate-950/60 border border-white/5 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              <span className="text-slate-200">{st.name}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-cyan-300 font-bold">{st.duration}</span>
              <Badge variant="success" size="sm">PASS</Badge>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
