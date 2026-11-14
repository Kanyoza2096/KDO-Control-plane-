import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { AwaitingTelemetry, asList } from '../../components/ui/AwaitingTelemetry';
import { useBackendQuery, metricNum } from '../../hooks/useBackendQuery';
import { api } from '../../lib/apiClient';
import { Cpu, Thermometer } from 'lucide-react';

export function ResourceHeatmap() {
  const { data, isLoading, isError } = useBackendQuery(['meta', 'engines'], () => api.getMetaEngines());
  const rows = asList(data, ['engines', 'items', 'data']).filter((row: any) => row && (row.id != null || row.engine_id != null || row.name != null || row.engine != null));

  return (
    <Card className="min-h-[280px]">
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2"><Cpu className="w-4 h-4 text-violet-400" /><span className="font-mono text-sm font-bold text-white uppercase">Engine resource telemetry</span></div>
        <Badge variant={isError ? (rows.length ? 'warning' : 'danger') : rows.length ? 'cyan' : 'secondary'} size="sm">{isLoading && !rows.length ? '…' : isError ? (rows.length ? 'STALE SNAPSHOT' : 'UNAVAILABLE') : `${rows.length} engines`}</Badge>
      </div>
      {isError && !rows.length ? <AwaitingTelemetry error="Meta engine telemetry is unreachable" /> : isLoading && !rows.length ? <AwaitingTelemetry label="Loading engine telemetry" /> : !rows.length ? (
        <AwaitingTelemetry label="No engine telemetry reported" detail="The resource surface stays empty until the backend reports engines." />
      ) : (
        <div>{isError && <div className="mb-2 text-[10px] text-amber-300">Refresh failed · retained engine telemetry may be stale.</div>}<div className="space-y-2 max-h-[330px] overflow-y-auto pr-1">
          {rows.map((row: any) => {
            const name = String(row.name ?? row.id ?? row.engine ?? row.engine_id);
            const load = metricNum(row.load_percentage, row.load, row.utilization, row.utilization_percent);
            const health = metricNum(row.health, row.health_percent);
            const temp = metricNum(row.temperature_c, row.temperatureC, row.temperature);
            const width = load == null ? null : Math.max(0, Math.min(100, load));
            return <div key={String(row.id ?? name)} className="rounded-xl border border-white/5 bg-slate-950/50 p-3">
              <div className="flex items-center justify-between gap-2"><span className="font-mono text-sm text-slate-100 truncate">{name}</span><span className="font-mono text-xs text-cyan-300">{load != null ? `${load}%` : '—'}</span></div>
              {width != null ? <div className="mt-2 h-2 rounded-full bg-slate-900 overflow-hidden"><div className="h-full rounded-full bg-cyan-400/70" style={{width:`${width}%`}} /></div> : <div className="mt-2 text-[10px] font-mono text-slate-600">load telemetry unavailable</div>}
              <div className="mt-2 flex flex-wrap gap-3 text-[11px] font-mono text-slate-500"><span>health {health != null ? `${health}%` : '—'}</span><span className="inline-flex items-center gap-1"><Thermometer className="w-3 h-3" />{temp != null ? `${temp}°C` : '—'}</span><span>status {String(row.status ?? '—')}</span></div>
            </div>;
          })}
        </div></div>
      )}
    </Card>
  );
}
