import { describeFieldValue } from '../../lib/activityLanguage';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { PulseAlert } from './types';
import { BellRing } from 'lucide-react';

interface AlertHistoryProps {
  alerts: PulseAlert[];
}

export function AlertHistory({ alerts }: AlertHistoryProps) {
  return (
    <Card variant="glass" className="p-4 space-y-3 font-mono text-xs">
      <div className="flex items-center justify-between pb-2 border-b border-white/5">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200 flex items-center gap-2">
          <BellRing className="w-4 h-4 text-purple-400" />
          Pulse Alert History
        </h2>
        <Badge variant="purple" size="sm">
          {alerts.length} ALERTS LOGGED
        </Badge>
      </div>

      <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
        {alerts.map((alert) => (
          <div
            key={alert.id}
            className="p-2.5 rounded-xl bg-slate-950/60 border border-white/5 flex items-start justify-between gap-3 text-[11px]"
          >
            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-200">{alert.subsystem}</span>
                <span className="text-[10px] text-slate-500">{alert.timestamp}</span>
              </div>
              <p className="text-slate-400">{alert.message}</p>
            </div>
            <Badge
              variant={
                alert.severity === 'high'
                  ? 'rose'
                  : alert.severity === 'medium'
                  ? 'warning'
                  : 'secondary'
              }
              size="sm"
            >
              {describeFieldValue('severity', alert.severity)}
            </Badge>
          </div>
        ))}
      </div>
    </Card>
  );
}
