import { Card } from '../../components/ui/Card';
import { AwaitingTelemetry, asList } from '../../components/ui/AwaitingTelemetry';
import { useBackendQuery } from '../../hooks/useBackendQuery';
import { api } from '../../lib/apiClient';
import { Award } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
export function QualityHistoryChart() {
  const q=useBackendQuery(['quality','history'],()=>api.getQualityHistory(),{refetchInterval:30_000});
  const data=asList(q.data,['history','items','data']).map((r:any)=>({date:String(r.date??r.timestamp??'UNKNOWN'),score:Number(r.score??r.quality_score??NaN)})).filter(r=>Number.isFinite(r.score));
  return <Card variant="glass" className="p-4 space-y-3 font-mono text-xs"><div className="flex items-center justify-between pb-2 border-b border-white/5"><h2 className="text-xs font-bold uppercase tracking-wider text-slate-200 flex items-center gap-2"><Award className="w-4 h-4 text-amber-400"/>Content Quality Score History</h2></div>{q.isLoading&&!data.length?<AwaitingTelemetry label="Loading quality history"/>:q.isError&&!data.length?<AwaitingTelemetry error={q.error?.message}/>:!data.length?<AwaitingTelemetry label="No quality history" detail="Backend returned no quality series — not simulated"/>:<>{q.isError&&<div className="text-[10px] text-amber-300">Refresh failed · last successful quality history is retained and may be stale.</div>}<div className="h-52 w-full pt-2"><ResponsiveContainer width="100%" height="100%"><LineChart data={data} margin={{top:10,right:10,left:-20,bottom:0}}><CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)"/><XAxis dataKey="date" stroke="#64748b" tick={{fontSize:10}}/><YAxis stroke="#64748b" domain={[0,100]} tick={{fontSize:10}}/><Tooltip/><Line type="monotone" dataKey="score" stroke="#f59e0b" strokeWidth={2} dot={{r:3}}/></LineChart></ResponsiveContainer></div></>}</Card>;
}
