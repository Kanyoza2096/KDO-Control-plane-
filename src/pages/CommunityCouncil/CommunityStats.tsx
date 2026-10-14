import { StatCard } from '../../components/ui/StatCard';
import { Activity } from 'lucide-react';
import { api } from '../../lib/apiClient';
import { useBackendQuery, metricNum } from '../../hooks/useBackendQuery';
import { displayMetric } from '../../utils/formatters';
import { asList } from '../../components/ui/AwaitingTelemetry';

/** Pure projector — values only from backend `getCouncilStats`. */
export function CommunityStats() {
  const { data, isLoading, isError, error } = useBackendQuery(['getCouncilStats'], () => api.getCouncilStats());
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
    { label: 'Members', value: pick('member_count', 'members'), delta: 'from backend' },
    { label: 'Active proposals', value: pick('active_proposals', 'activeProposals'), delta: 'from backend' },
    { label: 'Votes today', value: pick('votes_today', 'votes'), delta: 'from backend' },
    { label: 'Approval rate', value: pick('approval_rate', 'approval_pct'), delta: 'from backend' },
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
