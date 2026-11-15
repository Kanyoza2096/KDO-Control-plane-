import { StatCard } from '../../components/ui/StatCard';
import { Activity, GitBranch, Lightbulb, HeartPulse } from 'lucide-react';
import { api } from '../../lib/apiClient';
import { useBackendQuery } from '../../hooks/useBackendQuery';
import { displayMetric } from '../../utils/formatters';

function observedMindEventCount(payload: any): number | null {
  if (Array.isArray(payload?.recent_events)) return payload.recent_events.length;
  const keys = ['recent_decisions', 'recent_proposals', 'recent_conditions'];
  const hasEventCollections = keys.some((key) => Array.isArray(payload?.[key]));
  return hasEventCollections ? keys.reduce((total, key) => total + (Array.isArray(payload?.[key]) ? payload[key].length : 0), 0) : null;
}

export function BrainStats() {
  const query = useBackendQuery(['getOrganismMind'], () => api.getOrganismMind());
  const payload: any = query.data?.data ?? query.data ?? {};
  const counts = payload?.counts ?? {};
  const cards = [
    { label: 'Mind events observed', value: observedMindEventCount(payload), icon: <Activity className="w-4 h-4 text-cyan-400"/> },
    { label: 'Council decisions', value: counts.decisions ?? (Array.isArray(payload?.recent_decisions) ? payload.recent_decisions.length : null), icon: <GitBranch className="w-4 h-4 text-violet-400"/> },
    { label: 'Director proposals', value: counts.proposals ?? (Array.isArray(payload?.recent_proposals) ? payload.recent_proposals.length : null), icon: <Lightbulb className="w-4 h-4 text-amber-400"/> },
    { label: 'Condition events', value: counts.conditions ?? (Array.isArray(payload?.recent_conditions) ? payload.recent_conditions.length : null), icon: <HeartPulse className="w-4 h-4 text-emerald-400"/> },
  ];
  return <>{cards.map((card) => <StatCard key={card.label} label={card.label} value={query.isLoading || card.value == null ? '—' : displayMetric(card.value)} delta={query.isError ? 'backend unavailable' : query.isLoading ? 'loading' : 'backend read model'} deltaType="neutral" icon={card.icon} live={!query.isError && !query.isLoading && card.value != null}/>)}</>;
}
