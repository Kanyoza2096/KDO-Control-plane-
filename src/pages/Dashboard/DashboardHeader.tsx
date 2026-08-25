import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { useStore } from '../../store/useStore';
import { Play, Sparkles, RefreshCw } from 'lucide-react';

export function DashboardHeader() {
  const { addActivity, showToast, setCommandPaletteOpen } = useStore();

  const handleRunHealthCheck = () => {
    addActivity({
      source: 'metaengine',
      type: 'MANUAL_SYNTHETIC_RUN',
      message: 'Operator initiated global synthetic benchmark test: 1.48M RPS peak handled',
      status: 'success'
    });
    showToast('Synthetic Benchmark: 1.48M RPS peak handled with 0.8ms jitter.');
  };

  return (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-800/80">
      <div>
        <div className="flex items-center gap-2.5">
          <h1 className="text-xl md:text-2xl font-bold tracking-tight text-white font-mono">
            COMMAND MATRIX
          </h1>
          <Badge variant="cyan" liveDot>
            LIVE TELEMETRY
          </Badge>
        </div>
        <p className="text-xs text-slate-400 font-mono mt-0.5">
          Global Node Ingress, Autonomous MicroVMs &amp; Multi-Zone Consensus
        </p>
      </div>

      <div className="flex items-center gap-2.5">
        <Button
          variant="outline"
          size="sm"
          onClick={() => setCommandPaletteOpen(true)}
          leftIcon={<Sparkles className="w-3.5 h-3.5 text-sky-400" />}
          className="text-xs font-mono"
        >
          Quick Action
        </Button>
        <Button
          variant="cyber"
          size="sm"
          onClick={handleRunHealthCheck}
          leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
          className="text-xs"
        >
          Run Benchmark
        </Button>
      </div>
    </div>
  );
}
