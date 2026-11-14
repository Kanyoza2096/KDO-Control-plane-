import { Card } from '../../components/ui/Card';
import { AwaitingTelemetry, asList } from '../../components/ui/AwaitingTelemetry';
import { useBackendQuery } from '../../hooks/useBackendQuery';
import { api } from '../../lib/apiClient';
import { Target } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
export function CompetitiveAnalysisMatrix() {
  const q = useBackendQuery(['competitors','matrix'], () => api.getCompetitorsList(), { refetchInterval: 30_000 });
  const data = asList(q.data,['competitors','items','data']).map((r:any)=>({ competitor:String(r.name ?? r.competitor ?? r.id ?? 'Unknown'), score:Number(r.score ?? r.advantage_score ?? r.competitive_score ?? NaN) })).filter(r=>Number.isFinite(r.score));
  return <Card variant="glass" className="p-4 space-y-3 font-mono text-xs"><div className="flex items-center justify-between pb-2 border-b border-white/5"><h2 className="text-xs font-bold uppercase tracking-wider text-slate-200 flex items-center gap-2"><Target className="w-4 h-4 text-cyan-400"/>Competitive Advantage Index</h2></div>{q.isLoading&&!data.length?<AwaitingTelemetry label="Loading competitive telemetry"/>:q.isError&&!data.length?<AwaitingTelemetry error={q.error?.message}/>:!data.length?<AwaitingTelemetry label="No competitive scores" detail="Backend returned no score series — not simulated"/>:<>{q.isError&&<div className="text-[10px] text-amber-300">Refresh failed · last successful competitive snapshot is retained and may be stale.</div>}<div className="h-52 w-full pt-2"><ResponsiveContainer width="100%" height="100%"><BarChart data={data} margin={{top:10,right:10,left:-20,bottom:0}}><CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)"/><XAxis dataKey="competitor" stroke="#64748b" tick={{fontSize:10}}/><YAxis stroke="#64748b" domain={[0,100]} tick={{fontSize:10}}/><Tooltip/><Bar dataKey="score" fill="#06b6d4" radius={[6,6,0,0]}/></BarChart></ResponsiveContainer></div></>}</Card>;
}
