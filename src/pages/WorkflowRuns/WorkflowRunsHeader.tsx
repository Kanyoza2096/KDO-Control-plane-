import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { PlayCircle, RefreshCw, Filter } from 'lucide-react';
import { useStore } from '../../store/useStore';

interface WorkflowRunsHeaderProps {
  onRefresh: () => void;
}

export function WorkflowRunsHeader({ onRefresh }: WorkflowRunsHeaderProps) {
  const { showToast } = useStore();

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2 font-mono">
          <PlayCircle className="w-5 h-5 text-cyan-400" />
          WORKFLOW EXECUTION RUNS & AUDIT LOGS
        </h1>
        <p className="text-xs text-slate-400 font-mono mt-0.5">
          DAG execution history, step breakdown, exit codes, and latency distributions
        </p>
      </div>

      <div className="flex items-center gap-2">
        <Badge variant="cyan" size="md">
          SUCCESS RATE: NOT EXPOSED
        </Badge>
        <Button size="sm" variant="secondary" onClick={onRefresh} icon={<RefreshCw className="w-3.5 h-3.5" />}>
          Refresh
        </Button>
      </div>
    </div>
  );
}
