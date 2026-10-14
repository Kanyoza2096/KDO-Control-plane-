import { StatCard } from '../../components/ui/StatCard';
import { Radio, Activity, Cpu, ListTodo } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { api } from '../../lib/apiClient';
import { useBackendQuery, metricNum } from '../../hooks/useBackendQuery';
import { displayMetric } from '../../utils/formatters';

/**
 * Pure projector — Director status/tasks from backend; subsystems only if store has real data.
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
  const pending = taskList.filter((t) =>
    ['pending', 'awaiting', 'open'].includes(String(t.status || '').toLowerCase())
  ).length;

  const payload = status?.data ?? status ?? {};
  const mode = payload.mode || payload.status || payload.state;

  const loads = subsystems
    .map((s) => s.loadPercentage)
    .filter((n): n is number => typeof n === 'number' && Number.isFinite(n));
  const avgLoad =
    loads.length > 0 ? Math.round(loads.reduce((a, b) => a + b, 0) / loads.length) : null;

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
        label="Open tasks"
        value={displayMetric(pending)}
        delta={`${taskList.length} total from backend`}
        deltaType={pending > 0 ? 'neutral' : 'positive'}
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
