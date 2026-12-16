import { CheckCircle2, CircleDashed, Clock, User } from 'lucide-react';
import { Badge } from '../ui/Badge';
import { OperationalCard, MetricTile, LivePulseDot } from '../ui/OperationalCard';
import { describeFieldValue } from '../../lib/activityLanguage';

export type TaskStatus = {
  task_id: string;
  title: string;
  status: 'pending' | 'in_progress' | 'completed' | 'failed';
  assignee?: string;
  priority?: 'low' | 'medium' | 'high';
  created_at?: string;
};

export function TaskCard({ task }: { task: TaskStatus }) {
  const isRunning = task.status === 'in_progress';
  const isFailed = task.status === 'failed';
  const isHealthy = !isFailed;

  // Status dot logic
  const statusDot = isRunning ? (
    <span className="flex items-center gap-1.5 rounded-full bg-cyan-500/10 px-2 py-0.5 text-[10px] font-medium text-cyan-300">
      <LivePulseDot color="cyan" /> In Progress
    </span>
  ) : task.status === 'completed' ? (
    <span className="flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-300">
      <CheckCircle2 className="h-3 w-3" /> Completed
    </span>
  ) : (
    <span className="flex items-center gap-1.5 rounded-full bg-slate-500/10 px-2 py-0.5 text-[10px] font-medium text-slate-400">
      <CircleDashed className="h-3 w-3" /> Pending
    </span>
  );

  const statusBadge = isFailed ? (
    <Badge variant="warning">Failed</Badge>
  ) : task.priority === 'high' ? (
    <Badge variant="warning">High Priority</Badge>
  ) : null;

  return (
    <OperationalCard
      title={task.title}
      subtitle="Task reference recorded"
      statusDot={statusDot}
      statusBadge={statusBadge}
      isHealthy={isHealthy}
      metrics={
        <>
          <MetricTile
            icon={<User className="h-3.5 w-3.5 text-slate-400" />}
            label="Assignee"
            value={task.assignee || 'Unassigned'}
          />
          <MetricTile
            icon={<Clock className="h-3.5 w-3.5 text-slate-400" />}
            label="Status"
            value={describeFieldValue('status', task.status)}
          />
        </>
      }
      footer={
        <div className="flex flex-wrap items-center gap-3">
          <span><span className="text-slate-600">Created:</span>{' '}{task.created_at ? new Date(task.created_at).toLocaleString() : '—'}</span>
          <details><summary className="cursor-pointer text-[9px] text-slate-500">Technical task reference</summary><code className="break-all text-[9px] text-slate-400">{task.task_id}</code></details>
        </div>
      }
    />
  );
}
