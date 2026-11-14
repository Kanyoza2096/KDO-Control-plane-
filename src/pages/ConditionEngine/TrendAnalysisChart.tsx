import { Card } from '../../components/ui/Card';
import { AwaitingTelemetry, asList } from '../../components/ui/AwaitingTelemetry';
import { useBackendQuery } from '../../hooks/useBackendQuery';
import { api } from '../../lib/apiClient';
import { Activity } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';

export function TrendAnalysisChart() {
  const q = useBackendQuery(['condition','trend'], () => api.getConditionDecisions(), { refetchInterval: 30_000 });
  const rows = asList(q.data, ['trends','history','decisions','items','data']).map((r:any) => ({
    day: r.day ?? r.date ?? r.timestamp ?? null,
    engagement: Number(r.engagement ?? r.engagement_score ?? NaN),
    sentiment: Number(r.sentiment ?? r.sentiment_score ?? NaN),
    reach: Number(r.reach ?? r.reach_score ?? NaN),
  })).filter(r => r.day != null && [r.engagement,r.sentiment,r.reach].some(Number.isFinite));
  return <Card variant="glass" className="p-4 space-y-3 font-mono text-xs">
    <div className="flex items-center justify-between pb-2 border-b border-white/5"><h2 className="text-xs font-bold uppercase tracking-wider text-slate-200 flex items-center gap-2"><Activity className="w-4 h-4 text-cyan-400" />Backend-Reported Metric Trend Signals</h2></div>
    {q.isLoading && !rows.length ? <AwaitingTelemetry label="Loading trend telemetry" /> : q.isError && !rows.length ? <AwaitingTelemetry error={q.error?.message} /> : !rows.length ? <AwaitingTelemetry label="No trend telemetry" detail="Trend rows appear only when the backend supplies timestamps and metric values; no chart points are inferred." /> : <>{q.isError && <div className="text-[10px] text-amber-300">Refresh failed · showing the last successful trend snapshot.</div>}<div className="h-56 w-full pt-2"><ResponsiveContainer width="100%" height="100%"><LineChart data={rows} margin={{top:10,right:10,left:-20,bottom:0}}><CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)"/><XAxis dataKey="day" stroke="#64748b" tick={{fontSize:10}}/><YAxis stroke="#64748b" domain={[0,100]} tick={{fontSize:10}}/><Tooltip/><Line type="monotone" dataKey="engagement" stroke="#06b6d4" strokeWidth={2}/><Line type="monotone" dataKey="sentiment" stroke="#10b981" strokeWidth={2}/><Line type="monotone" dataKey="reach" stroke="#a855f7" strokeWidth={2}/></LineChart></ResponsiveContainer></div></>}
  </Card>;
}
