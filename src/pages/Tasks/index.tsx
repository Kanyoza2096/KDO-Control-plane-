import { useCallback, useEffect, useState } from 'react';
import { PageContainer } from '../../components/layout/PageContainer';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { useStore } from '../../store/useStore';
import { CheckSquare, Plus, RefreshCw, CircleAlert } from 'lucide-react';
import { api } from '../../lib/apiClient';

type TaskRecord = Record<string, any>;

function extractTaskRows(payload: any): TaskRecord[] | null {
  if (Array.isArray(payload)) return payload.filter((row) => row && typeof row === 'object');
  for (const key of ['tasks', 'items', 'data', 'results', 'records']) {
    if (Array.isArray(payload?.[key])) return payload[key].filter((row: any) => row && typeof row === 'object');
  }
  return null;
}

function valueFrom(row: TaskRecord, keys: string[], fallback = 'NOT EXPOSED'): string {
  for (const key of keys) {
    const value = row?.[key];
    if (typeof value === 'string' && value.trim()) return value.trim();
    if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  }
  return fallback;
}

function statusTone(status: string): 'emerald' | 'cyan' | 'rose' | 'amber' | 'secondary' {
  const s = status.toLowerCase();
  if (['completed', 'succeeded', 'success', 'done'].includes(s)) return 'emerald';
  if (['running', 'active', 'in_progress', 'executing'].includes(s)) return 'cyan';
  if (['failed', 'error', 'cancelled', 'canceled'].includes(s)) return 'rose';
  if (['queued', 'pending', 'waiting'].includes(s)) return 'amber';
  return 'secondary';
}

export function TasksPage() {
  const { showToast } = useStore();
  const [tasks, setTasks] = useState<TaskRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [observedAt, setObservedAt] = useState<string | null>(null);
  const [unsupportedShape, setUnsupportedShape] = useState(false);

  const loadTasks = useCallback(async () => {
    setLoading(true);
    setError(null);
    setUnsupportedShape(false);
    try {
      const payload = await api.getDirectorTasks();
      const rows = extractTaskRows(payload);
      if (rows === null) {
        setTasks([]);
        setUnsupportedShape(true);
      } else {
        setTasks(rows);
        setObservedAt(new Date().toISOString());
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Task records could not be loaded.');
      setTasks([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void loadTasks(); }, [loadTasks]);

  const runningTasks = tasks.filter((task) => {
    const status = valueFrom(task, ['status', 'state', 'phase'], '').toLowerCase();
    return ['running', 'active', 'in_progress', 'executing'].includes(status);
  }).length;

  return (
    <PageContainer>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2 font-mono">
            <CheckSquare className="w-5 h-5 text-cyan-400" />
            DISTRIBUTED TASK QUEUE & WORKER POOL
          </h1>
          <p className="text-xs text-slate-400 font-mono mt-0.5">
            Backend-reported task records. Task counts are not worker counts.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => void loadTasks()} variant="secondary" disabled={loading} icon={<RefreshCw className={loading ? 'animate-spin' : ''} />}>
            Refresh records
          </Button>
          <Button onClick={() => showToast('Task enqueue is not exposed by the backend contract yet. No task was created.')} variant="primary" icon={<Plus className="w-4 h-4" />}>
            Enqueue Task
          </Button>
        </div>
      </div>

      {error && (
        <div role="alert" className="flex items-start gap-2 rounded-xl border border-rose-400/20 bg-rose-400/5 p-3 text-sm text-rose-200">
          <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" />
          <div><strong>Task source unavailable</strong><p>{error}</p></div>
        </div>
      )}

      {unsupportedShape && !error && (
        <div role="status" className="rounded-xl border border-amber-400/20 bg-amber-400/5 p-3 text-sm text-amber-100">
          The endpoint responded, but its record-list shape is not recognized. No rows were inferred from the response.
        </div>
      )}

      <Card variant="glass" className="p-4 space-y-3 font-mono text-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-white/5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300">Backend Task Records</h2>
          <div className="flex flex-wrap gap-3 text-slate-400">
            <span>{loading ? 'Loading…' : `${tasks.length} records in response`}</span>
            <span>{loading ? 'Running tasks: —' : `Running tasks: ${runningTasks}`}</span>
            <span>Workers: NOT EXPOSED BY THIS ENDPOINT</span>
          </div>
        </div>
        {observedAt && <p className="text-[11px] text-slate-500">Last successful response received: {observedAt}. This timestamp is client observation time, not a backend observation timestamp.</p>}
        {!loading && !error && !unsupportedShape && tasks.length === 0 && (
          <div className="rounded-lg border border-white/10 p-4 text-slate-400">The endpoint returned an empty task list. This is 0 returned task records, not proof that no workers exist.</div>
        )}
        <div className="space-y-3">
          {tasks.map((task, index) => {
            const id = valueFrom(task, ['id', 'task_id', 'taskId', 'uuid'], `response-row-${index + 1}`);
            const title = valueFrom(task, ['title', 'name', 'label', 'task_name', 'taskName'], id);
            const status = valueFrom(task, ['status', 'state', 'phase']);
            const priority = valueFrom(task, ['priority', 'severity']);
            const worker = valueFrom(task, ['worker', 'worker_id', 'workerId', 'agent', 'agent_id', 'agentId']);
            const progress = task.progress ?? task.progress_percent ?? task.progressPercent;
            const hasProgress = typeof progress === 'number' && Number.isFinite(progress);
            return (
              <details key={id + '-' + index} className="rounded-xl border border-white/5 bg-white/[0.03] p-3.5">
                <summary className="cursor-pointer list-none space-y-2">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-semibold text-sm text-slate-200 break-words">{title}</div>
                      <div className="mt-1 text-[10px] text-slate-500 break-all">ID: {id}</div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={statusTone(status)}>{status.toUpperCase()}</Badge>
                      {priority !== 'NOT EXPOSED' && <Badge variant={priority.toLowerCase().includes('critical') || priority.toLowerCase() === 'p1' ? 'rose' : 'secondary'}>{priority}</Badge>}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-400">
                    <span>Worker/agent: {worker}</span>
                    <span>Progress: {hasProgress ? `${progress}%` : 'NOT EXPOSED'}</span>
                  </div>
                </summary>
                <div className="mt-3 border-t border-white/10 pt-3">
                  <div className="mb-2 text-[10px] uppercase tracking-wider text-slate-500">Raw backend record — source fields preserved</div>
                  <pre className="max-h-96 overflow-auto whitespace-pre-wrap break-words text-[11px] text-slate-300">{JSON.stringify(task, null, 2)}</pre>
                </div>
              </details>
            );
          })}
        </div>
      </Card>
    </PageContainer>
  );
}
