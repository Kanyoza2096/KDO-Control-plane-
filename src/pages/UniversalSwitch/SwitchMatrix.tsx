import { useMemo } from 'react';
import { Activity } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { AwaitingTelemetry } from '../../components/ui/AwaitingTelemetry';
import { useBackendQuery } from '../../hooks/useBackendQuery';
import { api } from '../../lib/apiClient';

export function SwitchMatrix() {
  const query = useBackendQuery(['getOrganismHands'], () => api.getOrganismHands());
  const payload: any = query.data ?? {};
  const rows = useMemo(() => Array.isArray(payload?.recent_events) ? payload.recent_events : [], [payload]);
  return <Card className="h-full space-y-3">
    <div className="flex items-center justify-between gap-2"><div className="flex items-center gap-2"><Activity className="h-4 w-4 text-cyan-300"/><h3 className="text-sm font-bold font-mono text-white uppercase">Recent Action Events</h3></div><Badge variant={query.isError ? (rows.length ? 'warning' : 'danger') : 'secondary'}>{query.isError ? (rows.length ? 'STALE SNAPSHOT' : 'UNAVAILABLE') : rows.length + ' EVENTS'}</Badge></div>
    <p className="text-[11px] leading-5 text-slate-400">Workspace-scoped activity emitted by the backend. Physical actuator controls are not exposed by this read model and are intentionally not simulated here.</p>
    {query.isLoading && !rows.length ? <AwaitingTelemetry label="Loading recent action events"/> : query.isError && !rows.length ? <AwaitingTelemetry error={query.error?.message || 'Action event inventory unavailable'}/> : !rows.length ? <AwaitingTelemetry label="No recent action events observed" detail="The backend returned an empty recent_events collection."/> : <>{query.isError && <div className="text-[10px] text-amber-300">Refresh failed · retained event rows may be stale.</div>}<div className="max-h-[380px] space-y-2 overflow-auto pr-1">{rows.slice(0, 30).map((row: any, index: number) => {
      const name = row?.event_name ?? row?.event_type ?? row?.type ?? 'Backend event';
      const id = row?.id ?? row?.event_id ?? index;
      const state = row?.status ?? row?.state ?? 'UNKNOWN';
      const message = row?.summary ?? row?.message ?? row?.description ?? row?.action ?? 'No event detail supplied';
      const failed = /fail|error/i.test(String(name) + ' ' + String(state));
      return <article key={String(id)} className="rounded-xl border border-white/[.07] bg-black/15 p-3">
        <div className="flex items-center justify-between gap-2"><span className="break-words text-xs font-semibold text-slate-200">{String(name)}</span><Badge variant={failed ? 'danger' : 'secondary'}>{String(state)}</Badge></div>
        <p className="mt-1 break-words text-[11px] leading-5 text-slate-400">{String(message)}</p>
        <div className="mt-2 text-[9px] font-mono text-slate-600">{String(row?.created_at ?? row?.timestamp ?? row?.occurred_at ?? 'Time not supplied')}</div>
      </article>;
    })}</div></>}
    <div className="border-t border-slate-800 pt-2 text-[10px] font-mono text-slate-500">READ MODEL: GET /organism/hands · no mutation authority</div>
  </Card>;
}
