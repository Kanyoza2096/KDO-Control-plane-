import { Card } from '../../components/ui/Card';
import { Cpu, ShieldCheck } from 'lucide-react';

export function RuleEngineMetrics() {
  return (
    <Card variant="glass" className="p-4 space-y-2 text-xs font-mono text-slate-400">
      <div className="flex items-center gap-2 border-b border-white/5 pb-2">
        <Cpu className="w-4 h-4 text-purple-400" />
        <span className="text-slate-300 font-semibold uppercase tracking-wider">Engine Performance</span>
      </div>
      <div className="flex justify-between py-1 border-b border-white/5">
        <span>Rule Evaluation Latency</span>
        <span className="text-emerald-400 font-bold">0.18 ms</span>
      </div>
      <div className="flex justify-between py-1 border-b border-white/5">
        <span>Memory Overhead</span>
        <span className="text-slate-200">14.2 MB</span>
      </div>
      <div className="flex justify-between py-1">
        <span>Compiles via</span>
        <span className="text-cyan-400 font-semibold">eBPF JIT Vectorizer</span>
      </div>
    </Card>
  );
}
