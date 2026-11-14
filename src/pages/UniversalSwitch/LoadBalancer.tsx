import { useMemo } from 'react';
import { Activity, CheckCircle2, AlertTriangle, Radio } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { AwaitingTelemetry } from '../../components/ui/AwaitingTelemetry';
import { useBackendQuery } from '../../hooks/useBackendQuery';
import { api } from '../../lib/apiClient';

export function LoadBalancer() {
  const query = useBackendQuery(['getOrganismHands'], () => api.getOrganismHands());
  const payload: any = query.data ?? {};
  const counts = payload?.counts ?? {};
  const recent = useMemo(() => Array.isArray(payload?.recent_events) ? payload.recent_events : [], [payload]);
  const categories = [
    { label: 'Completed actions', value: counts.publishes, icon: CheckCircle2 },
    { label: 'Failed actions', value: counts.failures, icon: AlertTriangle },
    { label: 'Reflex events', value: counts.reflexes, icon: Radio },
  ];
  return <Card className="h-full space-y-3">
    <div className="flex items-center justify-between gap-2"><div className="flex items-center gap-2"><Activity className="h-4 w-4 text-cyan-300"/><h3 className="text-sm font-bold font-mono text-white uppercase">Action Throughput Signals</h3></div><Badge variant={query.isError ? (recent.length ? 'warning' : 'danger') : 'secondary'}>{query.isError ? (recent.length ? 'STALE SNAPSHOT' : 'UNAVAILABLE') : recent.length + ' RECENT EVENTS'}</Badge></div>
    <p className="text-[11px] leading-5 text-slate-400">This endpoint exposes workspace action events, not infrastructure load, CPU utilization or request throughput. The counts below are backend-reported event categories only.</p>
    {query.isLoading && !recent.length ? <AwaitingTelemetry label="Loading action throughput signals"/> : query.isError && !recent.length ? <AwaitingTelemetry error={query.error?.message || 'Action activity endpoint unavailable'}/> : <>{query.isError && <div className="text-[10px] text-amber-300">Refresh failed · retained activity counts may be stale.</div>}<div className="grid grid-cols-1 gap-2 sm:grid-cols-3">{categories.map((category) => { const Icon = category.icon; return <div key={category.label} className="rounded-xl border border-white/[.07] bg-black/15 p-3"><div className="flex items-center gap-2 text-[10px] text-slate-400"><Icon className="h-4 w-4"/>{category.label}</div><div className="mt-2 text-2xl font-semibold tabular-nums text-white">{typeof category.value === 'number' ? category.value.toLocaleString() : '—'}</div></div>; })}</div></>}
    <div className="border-t border-slate-800 pt-2 text-[10px] font-mono text-slate-500">GET /organism/hands · activity counts are not resource utilization</div>
  </Card>;
}
