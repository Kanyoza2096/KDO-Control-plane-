import { StatCard } from '../../components/ui/StatCard';
import { Activity, GitBranch, Lightbulb, HeartPulse } from 'lucide-react';
import { api } from '../../lib/apiClient';
import { useBackendQuery } from '../../hooks/useBackendQuery';
import { displayMetric } from '../../utils/formatters';

export function BrainStats() {
  const query = useBackendQuery(['getOrganismMind'], () => api.getOrganismMind());
  const payload: any = query.data?.data ?? query.data ?? {};
  const counts = payload?.counts ?? {};
  const cards = [
    { label: 'Mind events observed', value: Array.isArray(payload?.recent_events) ? payload.recent_events.length : ['recent_decisions', 'recent_proposals', 'recent_conditions'].some((key) => Array.isArray(payload?.[key])) ? ['recent_decisions', 'recent_proposals', 'recent_conditions'].reduce((total, key) => total + (Array.isArray(payload?.[key]) ? payload[key].length : 0), 0) : null, icon: <Activity className="w-4 h-4 text-cyan-400"/> },
    { label: 'Council decisions', value: counts.decisions ?? (Array.isArray(payload?.recent_decisions) ? payload.recent_decisions.length : null), icon: <GitBranch className="w-4 h-4 text-violet-400"/> },
    { label: 'Director proposals', value: counts.proposals ?? (Array.isArray(payload?.recent_proposals) ? payload.recent_proposals.length : null), icon: <Lightbulb className="w-4 h-4 text-amber-400"/> },
    { label: 'Condition events', value: counts.conditions ?? (Array.isArray(payload?.recent_conditions) ? payload.recent_conditions.length : null), icon: <HeartPulse className="w-4 h-4 text-emerald-400"/> },
  ];
  return <>{cards.map((card) => <StatCard key={card.label} label={card.label} value={query.isLoading || card.value == null ? '—' : displayMetric(card.value)} delta={query.isError ? 'backend unavailable' : query.isLoading ? 'loading' : 'backend read model'} deltaType="neutral" icon={card.icon} live={!query.isError && !query.isLoading && card.value != null}/>)}</>;
}
