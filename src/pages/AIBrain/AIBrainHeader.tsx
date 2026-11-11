import { Badge } from '../../components/ui/Badge';
import { Sparkles } from 'lucide-react';

export function AIBrainHeader() {
  return (
    <div className="elite-page-heading flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-800/80">
      <div>
        <div className="flex items-center gap-2.5">
          <h1 className="text-xl md:text-2xl font-bold tracking-tight text-white font-mono flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-violet-400" />
            AI BRAIN NEURAL FABRIC
          </h1>
          <Badge variant="purple">BACKEND-REPORTED</Badge>
        </div>
        <p className="text-xs text-slate-400 font-mono mt-0.5">
          Model topology, performance and training signals are shown only when supplied by the connected backend.
        </p>
      </div>
      <div className="flex items-center gap-2.5">
        <Badge variant="warning" size="sm">UNBOUND MUTATION CONTROLS</Badge>
        <span className="text-[10px] text-slate-500 font-mono max-w-sm text-right">
          Warmup and cache-prune endpoints are not present in the live backend contract; controls are intentionally unavailable.
        </span>
      </div>
    </div>
  );
}
