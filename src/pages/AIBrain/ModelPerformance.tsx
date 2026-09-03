import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { useStore } from '../../store/useStore';
import { Sparkles, Cpu, RefreshCw } from 'lucide-react';

export function ModelPerformance() {
  const { models, triggerModelOptimization } = useStore();

  return (
    <Card className="h-full justify-between">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-violet-400" />
          <h3 className="text-sm font-bold font-mono text-white tracking-wide uppercase">
            Active Neural Models
          </h3>
        </div>
        <Badge variant="purple" size="sm">
          {models.length} LOADED
        </Badge>
      </div>

      <div className="space-y-2.5 overflow-y-auto max-h-[260px] pr-1">
        {models.map((model) => (
          <div
            key={model.id}
            className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800 text-xs font-mono"
          >
            <div className="flex items-center justify-between mb-1.5">
              <span className="font-bold text-slate-100">{model.name}</span>
              <Badge variant={model.status === 'healthy' ? 'success' : 'warning'} size="sm">
                {model.quantization}
              </Badge>
            </div>

            <div className="grid grid-cols-3 gap-2 text-[11px] text-slate-400 bg-[#080c16] p-2 rounded-lg border border-slate-800/80 mb-2">
              <div>SPEED: <strong className="text-cyan-300">{model.tokensPerSec} t/s</strong></div>
              <div>VRAM: <strong className="text-purple-300">{model.vramUsageGb} GB</strong></div>
              <div>LOSS: <strong className="text-emerald-400">{model.evalLoss}</strong></div>
            </div>

            <div className="flex items-center justify-between pt-1 text-[10px] text-slate-500">
              <span>PARAMS: {model.parameters}</span>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => triggerModelOptimization(model.id)}
                className="text-[10px] py-0.5 px-2 text-violet-400 hover:bg-violet-950/40"
                leftIcon={<RefreshCw className="w-2.5 h-2.5" />}
              >
                Optimize
              </Button>
            </div>
          </div>
        ))}
      </div>

      <div className="pt-2 border-t border-slate-800 text-[10px] font-mono text-slate-500 flex justify-between">
        <span>INFERENCE RUNTIME: VLLM ENGINE</span>
        <span>CUDA 12.8</span>
      </div>
    </Card>
  );
}
