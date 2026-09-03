import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { useStore } from '../../store/useStore';
import { api } from '../../lib/apiClient';
import { Sparkles, Cpu, RefreshCw } from 'lucide-react';

export function AIBrainHeader() {
  const { showToast } = useStore();

  const handleWarmup = async () => {
    try {
      await api.request('/ai/brain/warmup', { method: 'POST' });
      showToast('AI Brain warmup request accepted by backend.');
    } catch (error: any) {
      showToast(`AI Brain warmup failed: ${error?.message || 'backend error'}`);
    }
  };

  const handlePrune = async () => {
    try {
      await api.request('/ai/brain/cache/prune', { method: 'POST' });
      showToast('KV cache prune request accepted by backend.');
    } catch (error: any) {
      showToast(`KV cache prune failed: ${error?.message || 'backend error'}`);
    }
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
            BACKEND STATUS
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
          onClick={() => void handlePrune()}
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
