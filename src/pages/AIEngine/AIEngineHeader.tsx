import { Badge } from '../../components/ui/Badge';
import { Sparkles } from 'lucide-react';

export function AIEngineHeader() {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2 font-mono">
          <Sparkles className="w-5 h-5 text-cyan-400" />
          AI ENGINE & MODEL ORCHESTRATION
        </h1>
        <p className="text-xs text-slate-400 font-mono mt-0.5">
          Model weights configuration, inference hyper-parameters, vector embeddings, and real-time generation
        </p>
      </div>
      <Badge variant="cyan" size="md">
        CUDA 12.6 / TensorRT-LLM
      </Badge>
    </div>
  );
}
