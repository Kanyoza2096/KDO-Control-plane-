import { StatCard } from '../../components/ui/StatCard';
import { Activity } from 'lucide-react';
import { api } from '../../lib/apiClient';
import { useBackendQuery, metricNum } from '../../hooks/useBackendQuery';
import { displayMetric } from '../../utils/formatters';
import { asList } from '../../components/ui/AwaitingTelemetry';

/** Pure projector — values only from backend `getWorkflowHistory`. */
export function WorkflowRunsStats() {
  const { data, isLoading, isError, error } = useBackendQuery(['getWorkflowHistory'], () => api.getWorkflowHistory());
  const payload: any = (data as any)?.data ?? data ?? {};
  const list = asList(data, ['items', 'data', 'results', 'issues', 'events', 'messages', 'repos', 'rules', 'logs', 'runs', 'workflows']);

  const pick = (...keys: string[]) => {
    for (const k of keys) {
      if (k === '_list_len') return list.length;
      if (payload[k] !== undefined && payload[k] !== null) return payload[k];
    }
    return null;
  };

  const cards = [
    { label: 'Runs', value: pick('_list_len'), delta: 'from backend' },
    { label: 'Succeeded', value: pick('succeeded', 'success_count'), delta: 'from backend' },
    { label: 'Failed', value: pick('failed', 'failed_count'), delta: 'from backend' },
    { label: 'Running', value: pick('running', 'running_count'), delta: 'from backend' },
  ];

  return (
    <>
      {cards.map((c) => (
        <StatCard
          key={c.label}
          label={c.label}
          value={
            isLoading
              ? '—'
              : c.value === null || c.value === undefined
                ? '—'
                : typeof c.value === 'boolean'
                  ? c.value
                    ? 'yes'
                    : 'no'
                  : displayMetric(c.value as any)
          }
          delta={isError ? 'backend unreachable' : isLoading ? 'loading' : c.delta}
          deltaType="neutral"
          icon={<Activity className="w-4 h-4 text-cyan-400" />}
          live={!isError && !isLoading && c.value != null}
        />
      ))}
    </>
  );
}
