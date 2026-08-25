import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Activity, CheckCircle2, PlayCircle } from 'lucide-react';

export function CIPipelineStatus() {
  const jobs = [
    { name: 'eBPF Direct Kernel Build', repo: 'core-kernel-v2', duration: '1m 24s', status: 'passed' },
    { name: 'TensorRT Model Quantization', repo: 'tensorrt-llm-runner', duration: '4m 12s', status: 'passed' },
    { name: 'ZK Consensus Ring Tests', repo: 'zk-consensus-ring', duration: '52s', status: 'passed' },
    { name: 'Zero-Trust Policy Verification', repo: 'core-kernel-v2', duration: '34s', status: 'passed' },
  ];

  return (
    <Card variant="glass" className="p-4 space-y-3 font-mono text-xs">
      <div className="flex items-center justify-between border-b border-white/5 pb-2">
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-cyan-400" />
          <span className="font-bold text-slate-200 uppercase tracking-wider">
            Active GitHub Actions Runners
          </span>
        </div>
        <Badge variant="cyan" size="sm">
          RUNNER: SELF-HOSTED
        </Badge>
      </div>

      <div className="space-y-2">
        {jobs.map((j, idx) => (
          <div key={idx} className="p-2 rounded-lg bg-slate-950/60 border border-white/5 flex items-center justify-between">
            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-slate-200 font-semibold">{j.name}</span>
              </div>
              <div className="text-[10px] text-slate-400">
                {j.repo} · <span className="text-cyan-300">{j.duration}</span>
              </div>
            </div>
            <Badge variant="success" size="sm">PASSED</Badge>
          </div>
        ))}
      </div>
    </Card>
  );
}
