import { Card } from '../../components/ui/Card';
import { AwaitingTelemetry, asList } from '../../components/ui/AwaitingTelemetry';
import { useBackendQuery } from '../../hooks/useBackendQuery';
import { api } from '../../lib/apiClient';
import { TrendingUp } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
export function EngagementPredictionsChart() {
  const q=useBackendQuery(['predictions','forecast'],()=>api.getEngagementForecast(),{refetchInterval:30_000});
  const data=asList(q.data,['forecast','predictions','items','data']).map((r:any,i)=>({hour:String(r.hour??r.time??r.timestamp??i+1),actual:Number(r.actual??r.observed??NaN),predicted:Number(r.predicted??r.forecast??r.value??NaN)})).filter(r=>Number.isFinite(r.actual)||Number.isFinite(r.predicted));
  return <Card variant="glass" className="p-4 space-y-3 font-mono text-xs"><div className="flex items-center justify-between pb-2 border-b border-white/5"><h2 className="text-xs font-bold uppercase tracking-wider text-slate-200 flex items-center gap-2"><TrendingUp className="w-4 h-4 text-emerald-400"/>Actual vs. Predicted Engagement Overlay</h2></div>{q.isLoading&&!data.length?<AwaitingTelemetry label="Loading engagement forecast"/>:q.isError?<AwaitingTelemetry error={q.error?.message}/>:!data.length?<AwaitingTelemetry label="No forecast telemetry" detail="Backend returned no forecast series — not simulated"/>:<div className="h-56 w-full pt-2"><ResponsiveContainer width="100%" height="100%"><AreaChart data={data} margin={{top:10,right:10,left:-20,bottom:0}}><CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)"/><XAxis dataKey="hour" stroke="#64748b" tick={{fontSize:10}}/><YAxis stroke="#64748b" domain={[0,100]} tick={{fontSize:10}}/><Tooltip/><Area type="monotone" dataKey="actual" stroke="#10b981" fill="#10b981" fillOpacity={0.15} strokeWidth={2}/><Area type="monotone" dataKey="predicted" stroke="#06b6d4" fill="#06b6d4" fillOpacity={0.1} strokeWidth={2} strokeDasharray="4 4"/></AreaChart></ResponsiveContainer></div>}</Card>;
}
