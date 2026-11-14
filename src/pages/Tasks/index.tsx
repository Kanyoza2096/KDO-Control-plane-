import { useMemo, useState } from 'react';
import { PageContainer } from '../../components/layout/PageContainer';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { AwaitingTelemetry } from '../../components/ui/AwaitingTelemetry';
import { OperationalCard, MetricTile, LivePulseDot } from '../../components/ui/OperationalCard';
import { CheckSquare, Plus, ShieldAlert, Activity, User, Clock, AlertTriangle, Search, X } from 'lucide-react';
import { useBackendQuery } from '../../hooks/useBackendQuery';
import { api } from '../../lib/apiClient';

type DirectorTask = {
  id?: string;
  task_id?: string;
  title?: string;
  name?: string;
  status?: string;
  state?: string;
  assigned_to?: string;
  worker_id?: string;
  created_at?: string;
  priority?: string;
  [key: string]: any;
};

function extractTaskArray(data: any): DirectorTask[] {
  if (!data) return [];
  if (Array.isArray(data)) return data;
  const keys = ['tasks', 'items', 'data', 'results', 'jobs'];
  for (const k of keys) {
    if (Array.isArray(data[k])) return data[k];
  }
  if (data.data) {
    if (Array.isArray(data.data)) return data.data;
    for (const k of keys) {
      if (Array.isArray(data.data[k])) return data.data[k];
    }
  }
  return [];
}

const MAX_VISIBLE_TASKS = 50;

export function TasksPage() {
  const query = useBackendQuery(['tasks', 'live'], () => api.getDirectorTasks());
  const [search, setSearch] = useState('');
  
  const tasks = extractTaskArray(query.data);

  const filteredTasks = useMemo(() => {
    const needle = search.trim().toLowerCase();
    if (!needle) return tasks;
    return tasks.filter((t) => 
      JSON.stringify(t).toLowerCase().includes(needle)
    );
  }, [tasks, search]);

  const visibleTasks = filteredTasks.slice(0, MAX_VISIBLE_TASKS);
  const totalTasks = tasks.length;
  const activeTasks = tasks.filter((t) => {
    const s = (t.status || t.state || '').toLowerCase();
    return s === 'running' || s === 'in_progress';
  }).length;

  return (
    <PageContainer>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 font-mono text-xl font-bold text-slate-100">
            <CheckSquare className="h-5 w-5 text-cyan-400" />
            TASK QUEUE &amp; WORKER OPERATIONS
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            Backend-reported tasks, execution states, worker assignments and available queue operations.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="warning">ENQUEUE CONTRACT UNAVAILABLE</Badge>
          <Button disabled variant="secondary" icon={<Plus className="h-4 w-4" />}>
            Enqueue task
          </Button>
        </div>
      </div>

      {query.isLoading && totalTasks === 0 ? (
        <div className="mt-4">
          <AwaitingTelemetry label="Loading task queue…" />
        </div>
      ) : query.isError && totalTasks === 0 ? (
        <div className="mt-4">
          <AwaitingTelemetry error={query.error?.message || 'Task endpoint unreachable'} />
        </div>
      ) : totalTasks === 0 ? (
        <div className="mt-4">
          <AwaitingTelemetry
            label="No tasks in queue"
            detail="The backend returned an empty task list. No local or sample tasks are inserted."
          />
        </div>
      ) : (
        <div className="mt-4 space-y-4">
          {query.isError && <div role="status" className="rounded-lg border border-amber-400/20 bg-amber-400/5 p-2 text-[10px] text-amber-200">Refresh failed · the last successful task queue is retained and may be stale.</div>}
          {/* Summary tiles */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-slate-800 bg-slate-950/40 p-3">
              <div className="text-[10px] uppercase tracking-wider text-slate-500">Total tasks</div>
              <div className="mt-1 font-mono text-lg font-semibold text-slate-200">{totalTasks}</div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/40 p-3">
              <div className="text-[10px] uppercase tracking-wider text-slate-500">Active</div>
              <div className="mt-1 font-mono text-lg font-semibold text-cyan-300">{activeTasks}</div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/40 p-3">
              <div className="text-[10px] uppercase tracking-wider text-slate-500">Showing</div>
              <div className="mt-1 font-mono text-lg font-semibold text-slate-200">
                {Math.min(visibleTasks.length, MAX_VISIBLE_TASKS)} / {filteredTasks.length}
              </div>
            </div>
          </div>

          {/* Search bar */}
          <div className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-950/40 px-3 py-2">
            <Search className="h-4 w-4 text-slate-500" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by task ID, status, or content…"
              className="flex-1 bg-transparent text-xs text-slate-200 outline-none placeholder:text-slate-600"
            />
            {search && (
              <button onClick={() => setSearch('')} className="text-slate-500 hover:text-slate-300">
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Task cards */}
          <div className="space-y-4">
            {visibleTasks.map((task, idx) => {
              const taskId = task.task_id || task.id || `task-${idx}`;
              const title = task.title || task.name || 'Untitled task';
              const status = (task.status || task.state || 'pending').toLowerCase();
              const assignee = task.assigned_to || task.worker_id || 'Unassigned';
              
              const isRunning = status === 'running' || status === 'in_progress';
              const isFailed = status === 'failed' || status === 'error';
              const isHealthy = !isFailed;
              
              const statusPill = isRunning ? (
                <span className="flex items-center gap-1.5 rounded-full bg-cyan-500/10 px-2 py-0.5 text-[10px] font-medium text-cyan-300">
                  <LivePulseDot color="cyan" /> In Progress
                </span>
              ) : isFailed ? (
                <span className="flex items-center gap-1.5 rounded-full bg-rose-500/10 px-2 py-0.5 text-[10px] font-medium text-rose-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-rose-400" /> Failed
                </span>
              ) : (
                <span className="flex items-center gap-1.5 rounded-full bg-slate-500/10 px-2 py-0.5 text-[10px] font-medium text-slate-400">
                  <span className="h-1.5 w-1.5 rounded-full bg-slate-400" /> {status.toUpperCase()}
                </span>
              );

              return (
                <OperationalCard
                  key={taskId}
                  title={title}
                  subtitle={taskId}
                  isHealthy={isHealthy}
                  statusDot={statusPill}
                  statusBadge={
                    task.priority === 'high' ? (
                      <Badge variant="warning">High Priority</Badge>
                    ) : null
                  }
                  metrics={
                    <>
                      <MetricTile icon={<User className="h-3.5 w-3.5 text-slate-400" />} label="Assignee" value={assignee} />
                      <MetricTile icon={<Activity className="h-3.5 w-3.5 text-slate-400" />} label="Status" value={status.replace('_', ' ').toUpperCase()} />
                      <MetricTile icon={<Clock className="h-3.5 w-3.5 text-slate-400" />} label="Created" value={task.created_at ? new Date(task.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—'} />
                      <MetricTile icon={<AlertTriangle className="h-3.5 w-3.5 text-slate-400" />} label="Priority" value={(task.priority || 'normal').toUpperCase()} warn={task.priority === 'high'} />
                    </>
                  }
                />
              );
            })}
          </div>

          {/* Truncation notice */}
          {filteredTasks.length > MAX_VISIBLE_TASKS && (
            <div className="rounded-xl border border-slate-800 bg-slate-950/40 p-3 text-center text-xs text-slate-500">
              Showing the {MAX_VISIBLE_TASKS} most recent tasks. {filteredTasks.length - MAX_VISIBLE_TASKS} older tasks are hidden. Use search to find specific tasks.
            </div>
          )}
        </div>
      )}

      <Card variant="glass" className="mt-6 p-4">
        <div className="flex items-start gap-3">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
          <div>
            <h2 className="text-sm font-semibold text-slate-200">Command contract boundary</h2>
            <p className="mt-1 text-xs leading-5 text-slate-500">
              Task creation is intentionally disabled because the current backend contract does not expose a verified enqueue operation. This page will enable it only when a real governed command and result-verification path are available.
            </p>
          </div>
        </div>
      </Card>
    </PageContainer>
  );
}

export default TasksPage;
