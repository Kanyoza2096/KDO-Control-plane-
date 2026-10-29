import { StatCard } from '../../components/ui/StatCard';
import { Radio, Activity, Cpu, ListTodo } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { api } from '../../lib/apiClient';
import { useBackendQuery, metricNum } from '../../hooks/useBackendQuery';
import { displayMetric } from '../../utils/formatters';

/**
 * Pure projector — Director status/tasks from backend; subsystems only if store has real data.
 *
 * v-next: the "Open tasks" tile now clearly distinguishes between:
 *   - Active (pending/awaiting/open) — what the Director is about to work on
 *   - Historical (completed/failed/flagged) — the audit trail
 *
 * Previously the delta said "202 total from backend" while the value showed
 * "0", which read as a contradiction. The tile now says "0 active · 202 archived"
 * so the operator immediately understands that the Director is idle, and
 * 202 tasks have already been processed.
 */
export function DirectorStats() {
  const { subsystems } = useStore();

  const { data: status, isLoading, isError } = useBackendQuery(['director', 'status'], () =>
    api.getDirectorStatus()
  );
  const { data: tasks } = useBackendQuery(['director', 'tasks'], () => api.getDirectorTasks());

  const taskList: any[] = Array.isArray(tasks)
    ? tasks
    : tasks?.tasks || tasks?.data || [];

  // Classify tasks by lifecycle state, not just presence in the list.
  const activeStatuses = new Set(['pending', 'awaiting', 'open', 'queued', 'planned', 'running']);
  const active = taskList.filter((t) =>
    activeStatuses.has(String(t.status || t.state || '').toLowerCase())
  );
  const archived = taskList.length - active.length;
  const pendingCount = active.length;

  const payload = status?.data ?? status ?? {};
  const mode = payload.mode || payload.status || payload.state;

  const loads = subsystems
    .map((s) => s.loadPercentage)
    .filter((n): n is number => typeof n === 'number' && Number.isFinite(n));
  const avgLoad =
    loads.length > 0 ? Math.round(loads.reduce((a, b) => a + b, 0) / loads.length) : null;

  // The delta line summarizes the split so the "0 vs 202" contradiction
  // becomes a coherent state: "0 active · 202 archived".
  const tasksDelta = taskList.length === 0
    ? 'no tasks in history'
    : pendingCount > 0
      ? `${pendingCount} active · ${archived} archived`
      : `Director idle · ${archived} archived`;

  return (
    <>
      <StatCard
        label="Director status"
        value={isLoading ? '—' : mode ? String(mode) : '—'}
        delta={isError ? 'backend unreachable' : 'GET /director/status'}
        deltaType="neutral"
        icon={<Radio className="w-5 h-5" />}
        live={!isError && !isLoading}
      />

      <StatCard
        label="Active tasks"
        value={displayMetric(pendingCount)}
        delta={tasksDelta}
        deltaType={pendingCount > 0 ? 'neutral' : 'positive'}
        icon={<ListTodo className="w-5 h-5" />}
      />

      <StatCard
        label="Tracked subsystems"
        value={subsystems.length > 0 ? displayMetric(subsystems.length) : '—'}
        delta={subsystems.length ? 'from store' : 'none reported'}
        deltaType="neutral"
        icon={<Cpu className="w-5 h-5" />}
      />

      <StatCard
        label="Avg subsystem load"
        value={avgLoad != null ? `${avgLoad}%` : '—'}
        delta={avgLoad != null ? 'from director nodes' : 'no subsystem telemetry'}
        deltaType="neutral"
        icon={<Activity className="w-5 h-5" />}
        glow={avgLoad != null && avgLoad > 85 ? 'rose' : 'none'}
      />
    </>
  );
}
