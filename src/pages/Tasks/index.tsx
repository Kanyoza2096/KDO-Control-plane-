import { useState } from 'react';
import { PageContainer } from '../../components/layout/PageContainer';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { useStore } from '../../store/useStore';
import { CheckSquare, Play, Clock, AlertTriangle, CheckCircle2, RotateCw, Plus } from 'lucide-react';
import { LiveResourceList } from '../../components/ui/LiveResourceList';
import { api } from '../../lib/apiClient';
/* __LIVE_RESOURCE_INJECTED__ */

interface Task {
  id: string;
  title: string;
  worker: string;
  priority: 'P1-CRITICAL' | 'P2-HIGH' | 'P3-NORMAL';
  progress: number;
  status: 'running' | 'queued' | 'completed' | 'failed';
}

export function TasksPage() {
  const { showToast } = useStore();
  const [tasks, setTasks] = useState<Task[]>([]);

  return (
    <PageContainer>

      <LiveResourceList
        queryKey={['tasks', 'live']}
        fetcher={() => api.getDirectorTasks()}
        listKeys={['tasks','items','data']}
        title="Backend records"
        columns={['Name / id', 'Status']}
        emptyHint="Connected endpoint returned no rows — not simulated"
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2 font-mono">
            <CheckSquare className="w-5 h-5 text-cyan-400" />
            DISTRIBUTED TASK QUEUE & WORKER POOL
          </h1>
          <p className="text-xs text-slate-400 font-mono mt-0.5">
            Asynchronous job queues, dead-letter monitoring, worker allocations, and batch pipelines
          </p>
        </div>

        <Button onClick={() => showToast('Task enqueue is not exposed by the backend contract yet.')} variant="primary" icon={<Plus className="w-4 h-4" />}>
          Enqueue Task
        </Button>
      </div>

      <Card variant="glass" className="p-4 space-y-3 font-mono text-xs">
        <div className="flex items-center justify-between pb-2 border-b border-white/5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300">
            Active Job Execution Queue
          </h2>
          <span className="text-slate-500">{tasks.filter(t => t.status === 'running').length} Active Workers</span>
        </div>

        <div className="space-y-3">
          {tasks.map((task) => (
            <div
              key={task.id}
              className="p-3.5 rounded-xl bg-white/5 border border-white/5 space-y-2 hover:border-white/10 transition-colors"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-sm text-slate-200">{task.title}</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-900 text-slate-400 border border-white/5">
                    {task.worker}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <Badge variant={task.priority === 'P1-CRITICAL' ? 'rose' : task.priority === 'P2-HIGH' ? 'amber' : 'cyan'}>
                    {task.priority}
                  </Badge>
                  <Badge variant={task.status === 'completed' ? 'emerald' : task.status === 'running' ? 'cyan' : 'secondary'}>
                    {task.status.toUpperCase()}
                  </Badge>
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[11px] text-slate-400">
                  <span>Progress</span>
                  <span className="text-cyan-300 font-bold">{task.progress}%</span>
                </div>
                <div className="h-1.5 bg-slate-900 rounded-full overflow-hidden">
                  <div style={{ width: `${task.progress}%` }} className="h-full bg-cyan-500 rounded-full transition-all" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </PageContainer>
  );
}