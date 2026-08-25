import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { useStore } from '../../store/useStore';
import { Sparkles, Cpu, RefreshCw } from 'lucide-react';

export function AIBrainHeader() {
  const { showToast, addActivity } = useStore();

  const handleWarmup = () => {
    addActivity({
      source: 'brain',
      type: 'TENSOR_WARMUP',
      message: 'FP8 FlashAttention-3 kernels compiled and hot-cached in 8x H100 VRAM',
      status: 'success'
    });
    showToast('AI Brain: FlashAttention-3 kernels hot-cached.');
  };

  return (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-800/80">
      <div>
        <div className="flex items-center gap-2.5">
          <h1 className="text-xl md:text-2xl font-bold tracking-tight text-white font-mono flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-violet-400" />
            AI BRAIN NEURAL FABRIC
          </h1>
          <Badge variant="purple" liveDot>
            70B MoE ONLINE
          </Badge>
        </div>
        <p className="text-xs text-slate-400 font-mono mt-0.5">
          FlashAttention-3, Dynamic Quantization &amp; Continuous Alignment Loss Monitoring
        </p>
      </div>

      <div className="flex items-center gap-2.5">
        <Button
          variant="outline"
          size="sm"
          onClick={() => showToast('KV Cache pruned: Released 24.8 GB of stale context VRAM.')}
          leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
          className="text-xs font-mono"
        >
          Prune KV Cache
        </Button>
        <Button
          variant="cyber"
          size="sm"
          onClick={handleWarmup}
          leftIcon={<Cpu className="w-3.5 h-3.5" />}
          className="text-xs font-mono"
        >
          Warmup Kernels
        </Button>
      </div>
    </div>
  );
}
