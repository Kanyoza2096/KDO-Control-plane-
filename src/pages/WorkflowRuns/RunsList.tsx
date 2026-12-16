import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { RunItem } from './types';
import { PlayCircle, Clock, RotateCcw, ArrowRight } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { describeFieldValue } from '../../lib/activityLanguage';

interface RunsListProps {
  runs: RunItem[];
  onReplay: (id: string) => void;
}

export function RunsList({ runs, onReplay }: RunsListProps) {
  const { showToast } = useStore();

  return (
    <Card variant="glass" className="p-4 space-y-3 font-mono text-xs">
      <div className="flex items-center justify-between border-b border-white/5 pb-2">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200 flex items-center gap-2">
          <PlayCircle className="w-4 h-4 text-cyan-400" />
          Workflow run history
        </h2>
        <Badge variant="cyan" size="sm">
          {runs.length} recent runs
        </Badge>
      </div>

      <div className="space-y-3">
        {runs.map((run) => (
          <div
            key={run.id}
            className="p-3.5 rounded-xl bg-white/5 border border-white/5 flex flex-col md:flex-row md:items-center justify-between gap-3 hover:border-white/10 transition-colors"
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="font-bold text-sm text-slate-100">{run.workflowName}</span>
                <details className="text-[10px] text-slate-500"><summary className="cursor-pointer">Technical reference</summary><code className="mt-1 block break-all">{run.id}</code></details>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
                <span>Started by: <strong className="text-cyan-300">{describeFieldValue('type', run.trigger)}</strong></span>
                <span>Duration: <strong className="text-emerald-400">{run.duration}</strong></span>
                <span>Started: {run.startedAt}</span>
                <span>Steps completed: {run.stepsPassed}/{run.stepsTotal}</span>
                <span>By: {run.author}</span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Badge variant={run.status === 'completed' ? 'success' : run.status === 'running' ? 'warning' : 'error'}>
                {describeFieldValue('status', run.status)}
              </Badge>
              <Button size="sm" variant="secondary" onClick={() => onReplay(run.id)} icon={<RotateCcw className="w-3 h-3" />}>
                Run again
              </Button>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
