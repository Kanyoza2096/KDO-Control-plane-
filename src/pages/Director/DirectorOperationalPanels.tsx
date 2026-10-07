import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { AwaitingTelemetry, asList } from '../../components/ui/AwaitingTelemetry';
import { useBackendQuery } from '../../hooks/useBackendQuery';
import { api } from '../../lib/apiClient';
import { Activity, Bell, Brain, ListChecks } from 'lucide-react';

function value(payload: any, keys: string[]) {
  for (const k of keys) if (payload?.[k] != null) return payload[k];
  return '—';
}

export function DirectorOperationalPanels() {
  const summary = useBackendQuery(['director','summary'],()=>api.getDirectorSummary());
  const alerts = useBackendQuery(['director','alerts'],()=>api.getDirectorAlerts(20));
  const diagnostics = useBackendQuery(['director','diagnostics'],()=>api.getDirectorDiagnostics());
  const capabilities = useBackendQuery(['director','capabilities'],()=>api.getDirectorCapabilities());
  const alertRows=asList(alerts.data,['alerts','items','data']);
  const capabilityRows=asList(capabilities.data,['capabilities','items','data']);
  const diag=diagnostics.data?.data??diagnostics.data??{};
  const sum=summary.data?.data??summary.data??{};

  return <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
    <Card><div className="flex items-center justify-between mb-3"><div className="flex items-center gap-2"><Brain className="w-4 h-4 text-violet-400"/><span className="font-mono text-sm font-bold text-white uppercase">Executive summary</span></div><Badge variant={summary.isError?'danger':'cyan'} size="sm">{summary.isLoading?'…':summary.isError?'ERROR':'LIVE QUERY'}</Badge></div>{summary.isError?<AwaitingTelemetry error="Director summary endpoint is unreachable"/>:summary.isLoading?<AwaitingTelemetry label="Loading executive summary"/>:<div className="grid grid-cols-2 gap-3 text-xs font-mono">{[['posture',['posture','status','state']],['priority',['priority','current_priority']],['health',['health','health_score']],['mode',['mode','operating_mode']]].map(([l,ks])=><div key={String(l)} className="rounded-lg bg-slate-950/50 border border-white/5 p-3"><span className="text-slate-500 uppercase">{String(l)}</span><div className="mt-1 text-slate-100 font-bold break-words">{String(value(sum,ks as string[]))}</div></div>)}</div>}</Card>
    <Card><div className="flex items-center justify-between mb-3"><div className="flex items-center gap-2"><Bell className="w-4 h-4 text-amber-400"/><span className="font-mono text-sm font-bold text-white uppercase">Alerts</span></div><Badge variant={alertRows.length?'warning':'success'} size="sm">{alerts.isLoading?'…':`${alertRows.length} observed`}</Badge></div>{alerts.isError?<AwaitingTelemetry error="Director alerts endpoint is unreachable"/>:alerts.isLoading?<AwaitingTelemetry label="Loading alerts"/>:!alertRows.length?<AwaitingTelemetry label="No alerts reported"/>:<div className="space-y-2 max-h-44 overflow-y-auto">{alertRows.map((a:any,i:number)=><div key={String(a.id??i)} className="rounded-lg bg-slate-950/50 border border-white/5 p-2.5"><div className="flex gap-2 items-center"><Badge variant={/critical|high|error/i.test(String(a.severity??a.level))?'danger':'warning'} size="sm">{String(a.severity??a.level??'alert')}</Badge><span className="text-xs text-slate-200 break-words">{String(a.title??a.message??a.name??a.id??'alert')}</span></div></div>)}</div>}</Card>
    <Card><div className="flex items-center justify-between mb-3"><div className="flex items-center gap-2"><Activity className="w-4 h-4 text-cyan-400"/><span className="font-mono text-sm font-bold text-white uppercase">Diagnostics</span></div><Badge variant={diagnostics.isError?'danger':'cyan'} size="sm">{diagnostics.isLoading?'…':diagnostics.isError?'ERROR':'CONNECTED'}</Badge></div>{diagnostics.isError?<AwaitingTelemetry error="Director diagnostics endpoint is unreachable"/>:diagnostics.isLoading?<AwaitingTelemetry label="Loading diagnostics"/>:<div className="space-y-2 text-xs font-mono"><div className="grid grid-cols-2 gap-2">{['status','health','active_incidents','degraded_components'].map(k=><div key={k} className="rounded-lg bg-slate-950/50 border border-white/5 p-2"><span className="text-slate-500">{k}</span><div className="text-slate-200 mt-1 break-words">{String(diag?.[k]??'—')}</div></div>)}</div><div className="text-[11px] text-slate-500">Source: /director/diagnostics. No synthetic diagnostic findings are inserted.</div></div>}</Card>
    <Card><div className="flex items-center justify-between mb-3"><div className="flex items-center gap-2"><ListChecks className="w-4 h-4 text-emerald-400"/><span className="font-mono text-sm font-bold text-white uppercase">Capability registry</span></div><Badge variant={capabilityRows.length?'success':'secondary'} size="sm">{capabilities.isLoading?'…':`${capabilityRows.length} exposed`}</Badge></div>{capabilities.isError?<AwaitingTelemetry error="Director capabilities endpoint is unreachable"/>:capabilities.isLoading?<AwaitingTelemetry label="Loading capabilities"/>:!capabilityRows.length?<AwaitingTelemetry label="No capabilities reported"/>:<div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-44 overflow-y-auto">{capabilityRows.map((c:any,i:number)=><div key={String(c.id??c.name??i)} className="rounded-lg bg-slate-950/50 border border-white/5 p-2.5 text-xs font-mono"><div className="text-slate-200 break-words">{String(c.name??c.id??`capability-${i}`)}</div><div className="mt-1 text-[11px] text-slate-500">{String(c.status??c.enabled??'—')} · authority {String(c.authority??'—')}</div></div>)}</div>}</Card>
  </div>;
}
