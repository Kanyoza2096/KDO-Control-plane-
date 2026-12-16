import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { EmailLog } from './types';
import { Mail } from 'lucide-react';
import { describeFieldValue } from '../../lib/activityLanguage';

interface EmailDeliveryLogsProps {
  logs: EmailLog[];
}

export function EmailDeliveryLogs({ logs }: EmailDeliveryLogsProps) {
  return (
    <Card variant="glass" className="p-4 space-y-3 font-mono text-xs">
      <div className="flex items-center justify-between border-b border-white/5 pb-2">
        <div className="flex items-center gap-2">
          <Mail className="w-4 h-4 text-cyan-400" />
          <span className="font-bold text-slate-200 uppercase tracking-wider">
            Live SMTP Dispatch Queue & Delivery Ledger
          </span>
        </div>
        <Badge variant="cyan" size="sm">
          {logs.length} DELIVERIES
        </Badge>
      </div>

      <div className="space-y-2">
        {logs.map((log) => (
          <div
            key={log.id}
            className="p-3 rounded-xl bg-white/5 border border-white/5 flex flex-col md:flex-row md:items-center justify-between gap-2 hover:border-white/10 transition-colors"
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-200">{log.recipient}</span>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-900 text-cyan-400 border border-white/5">
                  {log.template}
                </span>
              </div>
              <p className="text-[11px] text-slate-400">{log.subject}</p>
            </div>

            <div className="flex items-center gap-3">
              <span className="text-[10px] text-slate-500">{log.latencyMs}ms · {log.timestamp}</span>
              <Badge
                variant={
                  log.status === 'delivered' ? 'success' : log.status === 'queued' ? 'warning' : 'error'
                }
              >
                {describeFieldValue('status', log.status)}
              </Badge>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
