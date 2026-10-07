import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { PublishingQueueItem } from './types';
import { Clock, Send } from 'lucide-react';

interface PublishingQueueTableProps {
  queue: PublishingQueueItem[];
  onDispatchNow: (id: string) => void;
}

export function PublishingQueueTable({ queue, onDispatchNow }: PublishingQueueTableProps) {
  return (
    <Card variant="glass" className="p-4 space-y-3 font-mono text-xs">
      <div className="flex items-center justify-between pb-2 border-b border-white/5">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200 flex items-center gap-2">
          <Clock className="w-4 h-4 text-amber-400" />
          Publishing Queue & Scheduled Broadcasts
        </h2>
        <Badge variant="warning" size="sm">
          {queue.length} QUEUED
        </Badge>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-white/10 text-slate-400 text-[11px]">
              <th className="pb-2 font-medium">CONTENT TITLE</th>
              <th className="pb-2 font-medium">TARGET CHANNEL</th>
              <th className="pb-2 font-medium">SCHEDULED</th>
              <th className="pb-2 font-medium">QUALITY SCORE</th>
              <th className="pb-2 font-medium text-right">ACTION</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {queue.map((item) => (
              <tr key={item.id} className="hover:bg-white/[0.02] transition-colors">
                <td className="py-2.5 font-bold text-slate-200">{item.title}</td>
                <td className="py-2.5 text-cyan-300 font-semibold">{item.channel}</td>
                <td className="py-2.5 text-slate-400 text-[11px]">{item.scheduledTime}</td>
                <td className="py-2.5 text-emerald-400 font-bold">{item.qualityScore == null ? '—' : `${item.qualityScore}/100`}</td>
                <td className="py-2.5 text-right">
                  {item.status === 'published' ? (
                    <Badge variant="success" size="sm">
                      PUBLISHED
                    </Badge>
                  ) : (
                    <Button
                      onClick={() => onDispatchNow(item.id)}
                      variant="primary"
                      size="sm"
                      icon={<Send className="w-3.5 h-3.5" />}
                    >
                      Dispatch Now
                    </Button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
