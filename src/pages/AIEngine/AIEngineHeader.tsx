import { Badge } from '../../components/ui/Badge';
import { Sparkles } from 'lucide-react';

export function AIEngineHeader() {
  return (
    <div className="elite-page-heading flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2 font-mono">
          <Sparkles className="w-5 h-5 text-cyan-400" />
          AI ENGINE & MODEL ORCHESTRATION
        </h1>
        <p className="text-xs text-slate-400 font-mono mt-0.5">
          Backend-reported model configuration, inference controls and generation telemetry.
        </p>
      </div>
      <Badge variant="cyan" size="md">
        MODEL CONFIGURATION
      </Badge>
    </div>
  );
}
