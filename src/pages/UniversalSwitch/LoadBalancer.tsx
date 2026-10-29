import { useMemo } from 'react';
import { Activity } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { AwaitingTelemetry, asList } from '../../components/ui/AwaitingTelemetry';
import { useBackendQuery } from '../../hooks/useBackendQuery';
import { api } from '../../lib/apiClient';

/** Reports only numeric load metrics explicitly emitted by the backend. */
export function LoadBalancer() {
  const query = useBackendQuery(['getOrganismHands'], () => api.getOrganismHands());
  const payload = (query.data as any)?.data ?? query.data ?? null;
  const rows = useMemo(() => asList(payload, ['hands', 'switches', 'actuators', 'items', 'results']), [payload]);
  const metrics = useMemo(() => rows.map((row: any) => {
    const candidates = ['load', 'load_current_a', 'loadCurrentA', 'current_a', 'utilization', 'utilization_percent', 'requests_per_second'];
    const key = candidates.find((name) => row?.[name] != null && Number.isFinite(Number(row[name])));
    return key ? { label: String(row.name ?? row.label ?? row.id ?? key), metric: key, value: Number(row[key]), unit: /percent|utilization/i.test(key) ? '%' : /request/i.test(key) ? 'rps' : /current|_a$/i.test(key) ? 'A' : '' } : null;
  }).filter(Boolean) as Array<{label:string;metric:string;value:number;unit:string}>, [rows]);

  return <Card className="h-full justify-between"><div className="flex items-center justify-between gap-3 mb-3"><div className="flex items-center gap-2"><Activity className="h-4 w-4 text-cyan-300"/><h3 className="text-sm font-bold font-mono text-white uppercase">Observed Load Metrics</h3></div><Badge variant="secondary">{metrics.length} METRICS</Badge></div>{query.isLoading ? <AwaitingTelemetry label="Loading load metrics"/> : query.isError ? <AwaitingTelemetry error={query.error?.message || 'Load metrics unavailable'}/> : metrics.length === 0 ? <AwaitingTelemetry label="No numeric load metrics reported" detail="No synthetic chart, peak draw, power factor, or load history is generated."/> : <div className="space-y-3">{metrics.map((metric) => <div key={`${metric.label}-${metric.metric}`}><div className="mb-1 flex items-center justify-between gap-3 text-xs"><span className="break-all text-slate-300">{metric.label}</span><strong className="font-mono text-cyan-200">{metric.value.toLocaleString()} {metric.unit}</strong></div><div className="h-2 overflow-hidden rounded bg-white/5"><div className="h-full rounded bg-cyan-400/70" style={{width:`${Math.max(0, Math.min(100, metric.unit === '%' ? metric.value : metric.value > 0 ? 100 * metric.value / Math.max(...metrics.map((item) => item.value), 1) : 0))}%`}}/></div><div className="mt-1 text-[9px] text-slate-600">Field: {metric.metric}</div></div>)}</div>}<div className="mt-3 border-t border-slate-800 pt-2 text-[10px] font-mono text-slate-500">Relative bars are calculated only from observed numeric values; no historical samples are inferred.</div></Card>;
}
