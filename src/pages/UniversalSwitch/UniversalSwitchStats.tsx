import { StatCard } from '../../components/ui/StatCard';
import { Activity, CheckCircle2, AlertTriangle, Radio } from 'lucide-react';
import { api } from '../../lib/apiClient';
import { useBackendQuery } from '../../hooks/useBackendQuery';

export function UniversalSwitchStats() {
  const query = useBackendQuery(['getOrganismHands'], () => api.getOrganismHands());
  const payload: any = query.data ?? {};
  const counts = payload?.counts ?? {};
  const cards = [
    { label: 'Recent action events', value: Array.isArray(payload?.recent_events) ? payload.recent_events.length : null, icon: <Activity className="h-4 w-4 text-cyan-400"/> },
    { label: 'Completed actions', value: typeof counts.publishes === 'number' ? counts.publishes : null, icon: <CheckCircle2 className="h-4 w-4 text-emerald-400"/> },
    { label: 'Failed actions', value: typeof counts.failures === 'number' ? counts.failures : null, icon: <AlertTriangle className="h-4 w-4 text-rose-400"/> },
    { label: 'Reflex events', value: typeof counts.reflexes === 'number' ? counts.reflexes : null, icon: <Radio className="h-4 w-4 text-violet-400"/> },
  ];
  return <>{cards.map((card) => <StatCard key={card.label} label={card.label} value={query.isLoading || card.value == null ? '—' : card.value.toLocaleString()} delta={query.isError ? 'backend unavailable' : query.isLoading ? 'loading' : 'GET /organism/hands'} deltaType="neutral" icon={card.icon} live={!query.isError && !query.isLoading && card.value != null}/>)}</>;
}
