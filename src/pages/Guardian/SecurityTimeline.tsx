import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { ShieldAlert } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { AwaitingTelemetry } from '../../components/ui/AwaitingTelemetry';
import { describeFieldValue } from '../../lib/activityLanguage';

/** Pure projector — timeline from guardian incidents in the store only. */
export function SecurityTimeline() {
  const incidents = useStore((s) => s.incidents);

  return (
    <Card className="h-full justify-between">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 text-emerald-400" />
          <h3 className="text-sm font-bold font-mono text-white tracking-wide uppercase">
            Security event timeline
          </h3>
        </div>
        <Badge variant={incidents.length ? 'cyan' : 'secondary'} size="sm">
          {incidents.length ? `${incidents.length} events` : 'NO DATA'}
        </Badge>
      </div>

      <div className="space-y-2.5 overflow-y-auto max-h-[260px] pr-1">
        {!incidents.length && (
          <AwaitingTelemetry
            label="No guardian incidents"
            detail="Populated from /guardian/issues"
            className="py-8"
          />
        )}
        {incidents.map((evt) => (
          <div
            key={evt.id}
            className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800 text-xs font-mono"
          >
            <div className="flex items-center justify-between gap-2 mb-1">
              <span className="text-[10px] text-slate-500 tabular-nums">
                {evt.detectedAt ? new Date(evt.detectedAt).toLocaleTimeString() : '—'}
              </span>
              <Badge
                variant={
                  evt.severity === 'critical' || evt.severity === 'high'
                    ? 'error'
                    : evt.severity === 'medium'
                      ? 'warning'
                      : 'success'
                }
                size="sm"
              >
                {describeFieldValue('severity', evt.severity)}
              </Badge>
            </div>
            <div className="text-slate-200 font-medium leading-snug">{evt.title}</div>
            <div className="text-[10px] text-slate-500 mt-1">
              {describeFieldValue('type', evt.vector)} · {describeFieldValue('status', evt.status)}
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
