import { StatCard } from '../../components/ui/StatCard';
import { Activity } from 'lucide-react';
import { api } from '../../lib/apiClient';
import { useBackendQuery, metricNum } from '../../hooks/useBackendQuery';
import { displayMetric } from '../../utils/formatters';
import { asList } from '../../components/ui/AwaitingTelemetry';

/** Pure projector — values only from backend `getMetrics`. */
export function ApiAnalyticsStats() {
  const { data, isLoading, isError, error } = useBackendQuery(['getMetrics'], () => api.getMetrics());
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
    { label: 'Requests', value: pick('request_count', 'total_requests'), delta: 'from backend' },
    { label: 'Errors', value: pick('error_count', 'errors'), delta: 'from backend' },
    { label: 'Latency', value: pick('avg_latency_ms', 'latency_ms'), delta: 'from backend' },
    { label: 'RPS', value: pick('rps', 'requests_per_second'), delta: 'from backend' },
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
