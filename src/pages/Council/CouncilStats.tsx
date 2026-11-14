import { StatCard } from '../../components/ui/StatCard';
import { Activity, Users, Layers, GitBranch } from 'lucide-react';
import { api } from '../../lib/apiClient';
import { useBackendQuery } from '../../hooks/useBackendQuery';

export function CouncilStats() {
  const statsQuery = useBackendQuery(['council', 'stats'], () => api.getCouncilStats());
  const membersQuery = useBackendQuery(['council', 'members'], () => api.getCouncilMembers());
  const historyQuery = useBackendQuery(['council', 'history'], () => api.getCouncilHistory());
  const stats: any = statsQuery.data?.data ?? statsQuery.data ?? {};
  const members: any = membersQuery.data?.members ?? membersQuery.data?.data?.members ?? [];
  const decisions: any = historyQuery.data?.decisions ?? historyQuery.data?.data?.decisions ?? [];
  const cards = [
    { label: 'Council availability', value: typeof stats.available === 'boolean' ? (stats.available ? 'AVAILABLE' : 'UNAVAILABLE') : '—', icon: <Activity className="h-4 w-4 text-cyan-400"/>, error: statsQuery.isError },
    { label: 'Council members', value: Array.isArray(members) ? members.length.toLocaleString() : '—', icon: <Users className="h-4 w-4 text-violet-400"/>, error: membersQuery.isError },
    { label: 'Persona seats', value: typeof stats.persona_count === 'number' ? stats.persona_count.toLocaleString() : '—', icon: <Layers className="h-4 w-4 text-amber-400"/>, error: statsQuery.isError },
    { label: 'Decision records', value: Array.isArray(decisions) ? decisions.length.toLocaleString() : '—', icon: <GitBranch className="h-4 w-4 text-emerald-400"/>, error: historyQuery.isError },
  ];
  return <>{cards.map((card) => <StatCard key={card.label} label={card.label} value={card.value} delta={card.error ? 'backend unavailable' : 'backend read model'} deltaType="neutral" icon={card.icon} live={!card.error && card.value !== '—'}/>)}</>;
}
