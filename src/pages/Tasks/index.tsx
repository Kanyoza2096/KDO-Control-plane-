import { useMemo, useState } from 'react';
import { PageContainer } from '../../components/layout/PageContainer';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { AwaitingTelemetry } from '../../components/ui/AwaitingTelemetry';
import { OperationalCard, MetricTile, LivePulseDot } from '../../components/ui/OperationalCard';
import { CheckSquare, ShieldAlert, Activity, User, Clock, AlertTriangle, Search, X, RefreshCw, CheckCircle2, XCircle } from 'lucide-react';
import { useBackendQuery } from '../../hooks/useBackendQuery';
import { api } from '../../lib/apiClient';
import { describeFieldValue } from '../../lib/activityLanguage';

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
  const [actionBusy, setActionBusy] = useState<string | null>(null);
  const [actionError, setActionError] = useState('');
  const [actionNotice, setActionNotice] = useState('');
  
  const tasks = extractTaskArray(query.data);

  const filteredTasks = useMemo(() => {
    const needle = search.trim().toLowerCase();
    if (!needle) return tasks;
    return tasks.filter((t) => 
      JSON.stringify(t).toLowerCase().includes(needle)
    );
  }, [tasks, search]);

  const decideTask = async (task: DirectorTask, decision: 'approve' | 'reject') => {
    const id = String(task.task_id || task.id || '').trim();
    const status = String(task.status || task.state || '').toLowerCase();
    if (!id) { setActionError('This task has no authoritative identifier. No decision was sent.'); return; }
    if (!['pending', 'pending_approval', 'awaiting_approval', 'needs_review', 'requires_approval'].includes(status)) {
      setActionError('Only explicitly pending Director tasks can receive a decision.');
      return;
    }
    if (query.isFetching || query.isError) {
      setActionError('Refresh the task queue successfully before sending a decision.');
      return;
    }
    const label = String(task.title || task.name || id);
    if (!window.confirm(`${decision === 'approve' ? 'Approve' : 'Reject'} pending Director task “${label}” (${id})? This submits a governed KCPG command.`)) return;
    setActionBusy(id);
    setActionError('');
    setActionNotice('');
    try {
      const response = decision === 'approve'
        ? await api.approveDirectorTask(id)
        : await api.rejectDirectorTask(id);
      if (response?.ok === false) throw new Error(response?.message || `Director task ${decision} was rejected by KCPG.`);
      const refreshed = await query.refetch();
      if (refreshed.isError) {
        setActionNotice(`The governed ${decision} command returned a response, but the queue refresh failed. The task's current state remains unverified.`);
      } else {
        setActionNotice(`The governed ${decision} command returned a response and the task queue was refreshed. Downstream execution is not inferred.`);
      }
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : `Director task ${decision} failed.`);
    } finally {
      setActionBusy(null);
    }
  };

  const visibleTasks = filteredTasks.slice(0, MAX_VISIBLE_TASKS);
  const verifyTaskOutcome = async (task: DirectorTask) => {
    const id = String(task.task_id || task.id || '').trim();
    const status = String(task.status || task.state || '').toLowerCase();
    const criteria = Array.isArray(task.success_criteria) ? task.success_criteria : [];
    const hasStructuredCriteria = criteria.some((criterion: any) =>
      criterion && typeof criterion === 'object'
      && typeof criterion.observer === 'string'
      && typeof criterion.metric_path === 'string'
      && typeof criterion.operator === 'string'
    );
    if (!id) { setActionError('This task has no authoritative identifier. No verification was sent.'); return; }
    if (!['completed', 'verified', 'ineffective'].includes(status) || !hasStructuredCriteria) {
      setActionError('Only completed tasks with structured success criteria can be verified.');
      return;
    }
    if (query.isFetching || query.isError) {
      setActionError('Refresh the task queue successfully before verifying an outcome.');
      return;
    }
    const label = String(task.title || task.name || id);
    if (!window.confirm(`Verify “${label}” (${id}) against fresh observer evidence? This does not execute or retry the task.`)) return;
    setActionBusy(id);
    setActionError('');
    setActionNotice('');
    try {
      const isPlatformTask = !String((task as any).workspace_id || '').trim() && String((task as any).scope_type || 'platform') === 'platform';
      const response = await api.verifyDirectorTaskOutcome(id, isPlatformTask);
      if (response?.ok === false) throw new Error(response?.message || 'Director outcome verification was rejected by KCPG.');
      const refreshed = await query.refetch();
      if (refreshed.isError) {
        setActionNotice('The governed verification command returned a response, but the task queue refresh failed. The latest outcome remains unverified in this view.');
      } else {
        const outcome = response?.data?.outcome ?? response?.outcome ?? response?.data?.result?.outcome;
        setActionNotice(`Outcome verification request returned${outcome ? ` · reported outcome: ${describeFieldValue('outcome', outcome)}` : ''}. The task queue was refreshed; inspect the task status and evidence before treating it as verified.`);
      }
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : 'Director outcome verification failed.');
    } finally {
      setActionBusy(null);
    }
  };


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
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="warning">GENERIC ENQUEUE UNAVAILABLE</Badge>
          <button type="button" onClick={() => void query.refetch()} disabled={query.isFetching} className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-200 hover:bg-white/5 disabled:opacity-50">
            <RefreshCw className={`h-3.5 w-3.5 ${query.isFetching ? 'animate-spin' : ''}`} />
            {query.isFetching ? 'Refreshing…' : 'Refresh queue'}
          </button>
        </div>
      </div>

      {(actionError || actionNotice) && (
        <div role={actionError ? 'alert' : 'status'} className={`mt-4 rounded-xl border p-3 text-xs leading-5 ${actionError ? 'border-rose-400/20 bg-rose-400/5 text-rose-200' : 'border-cyan-400/20 bg-cyan-400/5 text-cyan-100'}`}>
          {actionError || actionNotice}
        </div>
      )}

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
              placeholder="Search task references, status, or content…"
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
              const status = (task.status || task.state || 'unknown').toLowerCase();
              const assignee = task.assigned_to || task.worker_id || 'Unassigned';
              
              const isRunning = status === 'running' || status === 'in_progress';
              const isPending = ['pending', 'pending_approval', 'awaiting_approval', 'needs_review', 'requires_approval'].includes(status);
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
                  <span className="h-1.5 w-1.5 rounded-full bg-slate-400" /> {describeFieldValue('status', status)}
                </span>
              );

              return (
                <div key={taskId} className="space-y-2">
                <OperationalCard
                  title={title}
                  subtitle="Director task · technical reference available below"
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
                      <MetricTile icon={<Activity className="h-3.5 w-3.5 text-slate-400" />} label="Status" value={describeFieldValue('status', status)} />
                      <MetricTile icon={<Clock className="h-3.5 w-3.5 text-slate-400" />} label="Created" value={task.created_at ? new Date(task.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—'} />
                      <MetricTile icon={<AlertTriangle className="h-3.5 w-3.5 text-slate-400" />} label="Priority" value={describeFieldValue('priority', task.priority || 'normal')} warn={task.priority === 'high'} />
                      <MetricTile icon={<CheckCircle2 className="h-3.5 w-3.5 text-slate-400" />} label="Outcome verification" value={task.result?.outcome_verification?.outcome ? describeFieldValue('outcome', task.result.outcome_verification.outcome) : (Array.isArray(task.success_criteria) && task.success_criteria.length ? 'Ready to check' : 'Not configured')} />
                    </>
                  }
                />
                <details className="rounded-lg border border-white/5 bg-slate-950/30 px-3 py-2 text-[10px] text-slate-500">
                  <summary className="cursor-pointer">Technical task reference</summary>
                  <code className="mt-1 block break-all">{taskId}</code>
                </details>
                {['completed', 'verified', 'ineffective'].includes(status) && Array.isArray(task.success_criteria) && task.success_criteria.some((criterion: any) => criterion && typeof criterion === 'object' && typeof criterion.observer === 'string' && typeof criterion.metric_path === 'string') && (
                  <div className="flex flex-wrap items-center justify-end gap-2 rounded-xl border border-cyan-400/15 bg-cyan-400/[.025] px-3 py-2">
                    <span className="mr-auto text-[10px] text-cyan-100/70">Fresh evidence available for outcome reconciliation</span>
                    <button type="button" onClick={() => void verifyTaskOutcome(task)} disabled={!task.task_id && !task.id || !!actionBusy || query.isFetching || query.isError} className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/20 bg-cyan-400/5 px-3 py-2 text-[11px] text-cyan-100 disabled:opacity-40">
                      <CheckCircle2 className="h-3.5 w-3.5" />{actionBusy === String(task.task_id || task.id || '') ? 'Verifying…' : 'Verify outcome'}
                    </button>
                  </div>
                )}
                {isPending && (
                  <div className="flex flex-wrap items-center justify-end gap-2 rounded-xl border border-amber-400/15 bg-amber-400/[.025] px-3 py-2">
                    <span className="mr-auto text-[10px] text-amber-100/70">Pending Director decision</span>
                    <button type="button" onClick={() => void decideTask(task, 'approve')} disabled={!task.task_id && !task.id || !!actionBusy || query.isFetching || query.isError} className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/20 bg-emerald-400/5 px-3 py-2 text-[11px] text-emerald-200 disabled:opacity-40">
                      <CheckCircle2 className="h-3.5 w-3.5" />{actionBusy === String(task.task_id || task.id || '') ? 'Submitting…' : 'Approve'}
                    </button>
                    <button type="button" onClick={() => void decideTask(task, 'reject')} disabled={!task.task_id && !task.id || !!actionBusy || query.isFetching || query.isError} className="inline-flex items-center gap-1.5 rounded-lg border border-rose-400/20 bg-rose-400/5 px-3 py-2 text-[11px] text-rose-200 disabled:opacity-40">
                      <XCircle className="h-3.5 w-3.5" />Reject
                    </button>
                  </div>
                )}
                </div>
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
