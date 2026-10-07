import { Card } from '../../components/ui/Card';
import { AwaitingTelemetry, asList } from '../../components/ui/AwaitingTelemetry';
import { useBackendQuery } from '../../hooks/useBackendQuery';
import { api } from '../../lib/apiClient';
import { BarChart2 } from 'lucide-react';
export function LatencyPercentilesChart() {
  const q=useBackendQuery(['analytics','performance','latency'],()=>api.getAnalyticsPerformance(),{refetchInterval:30_000});
  const points=asList(q.data,['latency','points','series','items','data']).map((r:any)=>typeof r==='number'?r:Number(r.value??r.latency_ms??r.p95??NaN)).filter(Number.isFinite);
  return <Card variant="glass" className="p-4 space-y-3 font-mono text-xs"><div className="flex items-center justify-between pb-2 border-b border-white/5"><h2 className="text-xs font-bold uppercase tracking-wider text-slate-200 flex items-center gap-2"><BarChart2 className="w-4 h-4 text-cyan-400"/>Ingress Traffic &amp; Latency Percentiles</h2></div>{q.isLoading&&!points.length?<AwaitingTelemetry label="Loading latency telemetry"/>:q.isError?<AwaitingTelemetry error={q.error?.message}/>:!points.length?<AwaitingTelemetry label="No latency percentile telemetry" detail="Backend returned no latency series — not simulated"/>:<div className="h-32 flex items-end gap-1.5 pt-4 px-2">{points.map((h,i)=><div key={i} className="flex-1 flex flex-col items-center gap-1 group relative"><div style={{height:`${Math.min(130,Math.max(2,h))}px`}} className="w-full bg-cyan-500/20 rounded-t-sm border-t border-cyan-400/40"/><span className="text-[9px] font-mono text-slate-300 opacity-0 group-hover:opacity-100 absolute -top-5">{h}ms</span></div>)}</div>}</Card>;
}
