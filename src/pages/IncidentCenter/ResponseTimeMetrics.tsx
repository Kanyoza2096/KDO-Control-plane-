import { Card } from '../../components/ui/Card';
import { BarChart } from '../../components/charts/BarChart';
import { Badge } from '../../components/ui/Badge';
import { Clock } from 'lucide-react';
import { useStore } from '../../store/useStore';

/**
 * Pure projector — remediation chart only when incident data exists.
 */
export function ResponseTimeMetrics() {
  const incidents = useStore((s) => s.incidents);

  const data = incidents
    .filter((i) => i.mttr && i.mttr !== '—')
    .slice(0, 8)
    .map((i) => {
      const n = parseFloat(String(i.mttr).replace(/[^\d.]/g, ''));
      return {
        name: (i.title || i.id).slice(0, 16),
        value: Number.isFinite(n) ? n : 0,
        color:
          i.severity === 'critical'
            ? '#f43f5e'
            : i.severity === 'high'
              ? '#f59e0b'
              : '#38bdf8',
      };
    })
    .filter((d) => d.value > 0);

  return (
    <Card className="h-full justify-between">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-orange-400" />
          <h3 className="text-sm font-bold font-mono text-white tracking-wide uppercase">
            Remediation time (from incidents)
          </h3>
        </div>
        <Badge variant={data.length ? 'success' : 'secondary'} size="sm">
          {data.length ? `${data.length} samples` : 'NO DATA'}
        </Badge>
      </div>

      {data.length > 0 ? (
        <BarChart data={data} height={220} defaultColor="#06b6d4" />
      ) : (
        <div className="h-[220px] flex items-center justify-center text-xs font-mono text-slate-500">
          No MTTR samples from backend incidents yet
        </div>
      )}

      <div className="pt-2 border-t border-slate-800 text-[11px] font-mono text-slate-400 flex items-center justify-between">
        <span>
          {data.length
            ? `AVG MTTR: ${(data.reduce((a, b) => a + b.value, 0) / data.length).toFixed(1)}s`
            : 'AVG MTTR: —'}
        </span>
        <span className="text-slate-500">source: guardian/incidents</span>
      </div>
    </Card>
  );
}
