import { Badge } from '../../components/ui/Badge';
import { Sparkles } from 'lucide-react';

export function AIBrainHeader() {
  return (
    <div className="elite-page-heading grid min-w-0 grid-cols-1 gap-4 border-b border-slate-800/80 pb-3 xl:grid-cols-[minmax(0,1fr)_minmax(15rem,auto)] xl:items-center">
      <div className="min-w-0">
        <div className="flex min-w-0 flex-wrap items-center gap-2.5">
          <h1 className="flex min-w-0 items-center gap-2 break-words text-xl font-bold tracking-tight text-white font-mono sm:text-2xl">
            <Sparkles className="h-6 w-6 shrink-0 text-violet-400" />
            <span>AI BRAIN / WORKSPACE INTELLIGENCE</span>
          </h1>
          <Badge variant="purple">BACKEND-REPORTED</Badge>
        </div>
        <p className="mt-1 max-w-4xl break-words text-xs leading-5 text-slate-400 font-mono">
          Workspace mind events and configured AI profiles are projected from their actual backend contracts. Model topology, training and performance metrics remain unavailable until exposed.
        </p>
      </div>
      <div className="flex min-w-0 flex-col items-start gap-2 sm:flex-row sm:flex-wrap sm:items-center xl:justify-end">
        <Badge variant="warning" size="sm">UNBOUND MUTATION CONTROLS</Badge>
        <span className="max-w-xl break-words text-left text-[10px] leading-4 text-slate-500 font-mono xl:max-w-sm xl:text-right">
          Warmup and cache-prune endpoints are not present in the live backend contract; controls are intentionally unavailable.
        </span>
      </div>
    </div>
  );
}
