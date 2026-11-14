import { Database, Activity, CheckCircle2, AlertTriangle, Radio } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { AwaitingTelemetry } from '../../components/ui/AwaitingTelemetry';
import { useBackendQuery } from '../../hooks/useBackendQuery';
import { api } from '../../lib/apiClient';

export function PowerGridCanvas() {
  const query = useBackendQuery(['getOrganismHands'], () => api.getOrganismHands());
  const payload: any = query.data ?? {};
  const counts = payload?.counts ?? {};
  const groups = [
    { label: 'Completed actions', value: counts.publishes, icon: CheckCircle2, tone: 'text-emerald-300' },
    { label: 'Failed actions', value: counts.failures, icon: AlertTriangle, tone: 'text-rose-300' },
    { label: 'Reflex events', value: counts.reflexes, icon: Radio, tone: 'text-violet-300' },
  ];
  const observedAt = payload?.at;
  const hasObservation = Boolean(payload?.workspace_id || payload?.at || payload?.counts || payload?.recent_events);
  return <Card className="h-full space-y-3">
    <div className="flex items-center justify-between gap-2"><div className="flex items-center gap-2"><Database className="h-4 w-4 text-cyan-300"/><h2 className="text-sm font-bold font-mono text-white uppercase">Action Activity Overview</h2></div><Badge variant={query.isError ? (hasObservation ? 'warning' : 'danger') : query.isLoading ? 'warning' : 'secondary'}>{query.isError ? (hasObservation ? 'STALE SNAPSHOT' : 'UNAVAILABLE') : query.isLoading ? 'LOADING' : 'WORKSPACE READ MODEL'}</Badge></div>
    <p className="text-[11px] leading-5 text-slate-400">The current Organism Hands contract reports completed jobs, failures and reflex events. It does not expose physical switch, voltage, load or power-grid telemetry.</p>
    {query.isLoading && !hasObservation ? <AwaitingTelemetry label="Loading workspace action activity"/> : query.isError && !hasObservation ? <AwaitingTelemetry error={query.error?.message || 'Action activity endpoint unavailable'}/> : <>{query.isError && <div className="text-[10px] text-amber-300">Refresh failed · retained action counts may be stale.</div>}<div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
      {groups.map((group) => { const Icon = group.icon; return <div key={group.label} className="rounded-xl border border-white/[.07] bg-black/15 p-3"><div className={'flex items-center gap-2 text-[10px] ' + group.tone}><Icon className="h-4 w-4"/>{group.label}</div><div className="mt-2 text-2xl font-semibold tabular-nums text-white">{typeof group.value === 'number' ? group.value.toLocaleString() : '—'}</div></div>; })}
    </div></>}
    <div className="flex items-center justify-between border-t border-slate-800 pt-2 text-[10px] font-mono text-slate-500"><span>GET /organism/hands</span><span>{observedAt ? 'Observed ' + String(observedAt) : 'Observation time unavailable'}</span></div>
  </Card>;
}
