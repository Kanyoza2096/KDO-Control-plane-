import { Cpu, GitBranch, Lightbulb, HeartPulse, Clock3 } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { AwaitingTelemetry } from '../../components/ui/AwaitingTelemetry';
import { useBackendQuery } from '../../hooks/useBackendQuery';
import { api } from '../../lib/apiClient';
import { OperationalActivityIndicator } from '../../components/ui/OperationalActivityIndicator';

function eventTitle(event: any, fallback: string) {
  return String(event?.title ?? event?.summary ?? event?.event_name ?? event?.event_type ?? event?.name ?? fallback);
}
function eventDetail(event: any) {
  return String(event?.description ?? event?.message ?? event?.reason ?? event?.status ?? event?.state ?? 'No additional detail supplied');
}
function eventTime(event: any) {
  const time = event?.created_at ?? event?.timestamp ?? event?.occurred_at ?? event?.at;
  return typeof time === 'string' ? time : 'Time not supplied';
}

export function NeuralNetworkViz() {
  const query = useBackendQuery(['getOrganismMind'], () => api.getOrganismMind());
  const payload: any = query.data?.data ?? query.data ?? {};
  const groups = [
    { key: 'recent_decisions', label: 'Recent decisions', icon: GitBranch, tone: 'text-violet-300' },
    { key: 'recent_proposals', label: 'Director proposals', icon: Lightbulb, tone: 'text-amber-300' },
    { key: 'recent_conditions', label: 'Condition changes', icon: HeartPulse, tone: 'text-emerald-300' },
  ];
  const total = groups.reduce((sum, group) => sum + (Array.isArray(payload?.[group.key]) ? payload[group.key].length : 0), 0);
  const observedAt = payload?.at ?? payload?.observed_at ?? payload?.observedAt ?? null;
  return <Card className="h-full space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-2"><Cpu className="h-4 w-4 text-violet-300"/><h2 className="text-sm font-bold font-mono text-white uppercase">Mind Activity & Evidence</h2></div>
      <div className="flex flex-wrap items-center gap-2"><OperationalActivityIndicator active={query.isFetching} available={!query.isError && !query.isLoading} label="AI Brain evidence feed" activeLabel="SYNCING" idleLabel="OBSERVED"/><Badge variant={query.isError ? (total ? 'warning' : 'danger') : query.isLoading ? 'warning' : total ? 'success' : 'secondary'}>{query.isError ? (total ? 'STALE SNAPSHOT' : 'UNAVAILABLE') : query.isLoading ? 'LOADING' : total + ' EVENTS'}</Badge><span className="text-[10px] text-slate-500">Workspace-scoped</span></div>
    </div>
    <p className="text-[11px] leading-5 text-slate-400">The backend mind endpoint reports decision, proposal and condition events. It does not expose neural topology or model-layer telemetry, so this view presents the records actually returned.</p>
    {query.isLoading && total === 0 ? <AwaitingTelemetry label="Loading workspace mind activity"/> : query.isError && total === 0 ? <AwaitingTelemetry error={query.error?.message || 'Mind activity endpoint unavailable'}/> : total === 0 ? <AwaitingTelemetry label="No mind activity records observed" detail="The backend returned no recent decision, proposal or condition events."/> : <><div className="text-[10px] text-amber-300">{query.isError ? 'Refresh failed · displaying retained mind activity.' : ''}</div><div className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
      {groups.map((group) => {
        const rows = Array.isArray(payload?.[group.key]) ? payload[group.key] : [];
        const Icon = group.icon;
        return <section key={group.key} className="min-w-0 rounded-2xl border border-white/[.07] bg-black/15 p-3">
          <div className="mb-3 flex items-center justify-between gap-2"><div className={'flex items-center gap-2 text-xs font-semibold ' + group.tone}><Icon className="h-4 w-4"/>{group.label}</div><Badge variant="secondary">{rows.length}</Badge></div>
          {rows.length ? <div className="space-y-2">{rows.slice(0, 5).map((event: any, index: number) => <article key={String(event?.id ?? event?.event_id ?? (group.key + '-' + index))} className="rounded-xl border border-white/[.06] bg-white/[.02] p-3">
            <div className="break-words text-xs font-medium text-slate-200">{eventTitle(event, 'Backend event ' + (index + 1))}</div>
            <p className="mt-1 break-words text-[11px] leading-5 text-slate-400">{eventDetail(event)}</p>
            <div className="mt-2 flex items-center gap-1 text-[9px] text-slate-600"><Clock3 className="h-3 w-3"/>{eventTime(event)}</div>
          </article>)}</div> : <div className="rounded-xl border border-dashed border-white/[.07] p-3 text-[11px] text-slate-500">No records in this category.</div>}
        </section>;
      })}
    </div></>}
    <div className="border-t border-slate-800 pt-2 text-[10px] font-mono text-slate-500">SOURCE: GET /organism/mind {observedAt ? '· OBSERVED AT ' + String(observedAt) : '· observation time unavailable'}</div>
  </Card>;
}
