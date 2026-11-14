import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { AwaitingTelemetry, asList } from '../../components/ui/AwaitingTelemetry';
import { useBackendQuery } from '../../hooks/useBackendQuery';
import { api } from '../../lib/apiClient';
import { Gauge, Activity } from 'lucide-react';

export function BottleneckDetection() {
  const { data, isLoading, isError } = useBackendQuery(['meta', 'diagnoses'], () => api.getMetaDiagnoses());
  const rows = asList(data, ['diagnoses', 'bottlenecks', 'findings', 'items', 'data']).filter((row: any) => row && (row.id != null || row.diagnosis_id != null || row.title != null || row.name != null || row.engine != null || row.reason != null));

  return (
    <Card className="min-h-[280px]" glow={rows.length ? 'amber' : 'none'}>
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2"><Gauge className="w-4 h-4 text-amber-400" /><span className="font-mono text-sm font-bold text-white uppercase">Bottleneck & diagnosis feed</span></div>
        <Badge variant={isError ? (rows.length ? 'warning' : 'danger') : rows.length ? 'warning' : 'secondary'} size="sm">{isLoading && !rows.length ? '…' : isError ? (rows.length ? 'STALE SNAPSHOT' : 'UNAVAILABLE') : `${rows.length} findings`}</Badge>
      </div>
      {isError && !rows.length ? <AwaitingTelemetry error="Meta diagnosis feed is unreachable" /> : isLoading && !rows.length ? <AwaitingTelemetry label="Loading diagnosis telemetry" /> : !rows.length ? (
        <AwaitingTelemetry label="No diagnosis findings reported" detail="No backend diagnosis rows are currently exposed." />
      ) : (
        <div>{isError && <div className="mb-2 text-[10px] text-amber-300">Refresh failed · retained diagnosis records may be stale.</div>}<div className="space-y-2 max-h-[330px] overflow-y-auto pr-1">
          {rows.map((row: any) => {
            const title = String(row.title ?? row.name ?? row.engine ?? row.reason ?? row.id ?? row.diagnosis_id);
            const severity = String(row.severity ?? row.status ?? row.level ?? 'unknown');
            const metric = row.latency_ms ?? row.latency ?? row.duration_ms ?? row.load ?? row.utilization;
            return <div key={String(row.id ?? row.diagnosis_id ?? title)} className="rounded-xl border border-white/5 bg-slate-950/50 p-3">
              <div className="flex items-center gap-2"><Activity className="w-3.5 h-3.5 text-amber-400" /><span className="font-mono text-sm text-slate-100 truncate flex-1">{title}</span><Badge variant={/critical|high|error|degraded|warning/i.test(severity) ? 'warning' : 'secondary'} size="sm">{severity}</Badge></div>
              <div className="mt-2 grid grid-cols-2 gap-2 text-[11px] font-mono text-slate-500"><span>metric <b className="text-slate-300">{metric != null ? String(metric) : '—'}</b></span><span>cause <b className="text-slate-300">{String(row.cause ?? row.diagnosis ?? row.detail ?? '—')}</b></span></div>
            </div>;
          })}
        </div></div>
      )}
    </Card>
  );
}
