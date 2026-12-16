import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { PublishingQueueItem } from './types';
import { Clock, ShieldAlert } from 'lucide-react';
import { describeFieldValue } from '../../lib/activityLanguage';

interface PublishingQueueTableProps {
  queue: PublishingQueueItem[];
}

export function PublishingQueueTable({ queue }: PublishingQueueTableProps) {
  return (
    <Card variant="glass" className="p-4 space-y-3 font-mono text-xs">
      <div className="flex items-center justify-between pb-2 border-b border-white/5">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200 flex items-center gap-2">
          <Clock className="w-4 h-4 text-amber-400" />
          Publishing Queue & Scheduled Broadcasts
        </h2>
        <Badge variant="warning" size="sm">
          {queue.length} items in queue
        </Badge>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-white/10 text-slate-400 text-[11px]">
              <th className="pb-2 font-medium">Content</th>
              <th className="pb-2 font-medium">Publishing destination</th>
              <th className="pb-2 font-medium">Scheduled for</th>
              <th className="pb-2 font-medium">Content quality</th>
              <th className="pb-2 font-medium text-right">ACTION</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {queue.map((item) => (
              <tr key={item.id} className="hover:bg-white/[0.02] transition-colors">
                <td className="py-2.5 font-bold text-slate-200">{item.title}</td>
                <td className="py-2.5 text-cyan-300 font-semibold">{item.channel}</td>
                <td className="py-2.5 text-slate-400 text-[11px]">{item.scheduledTime || 'Not provided'}</td>
                <td className="py-2.5 text-emerald-400 font-bold">{item.qualityScore == null ? '—' : `${item.qualityScore}/100`}</td>
                <td className="py-2.5 text-right">
                  {item.status === 'published' ? (
                    <Badge variant="success" size="sm">
                      Published
                    </Badge>
                  ) : item.status === 'unknown' ? (
                    <Badge variant="secondary" size="sm">Status not confirmed</Badge>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-md border border-amber-500/20 px-2 py-1 text-[10px] text-amber-300" title="Direct dispatch is not implemented on this surface">
                      <ShieldAlert className="h-3 w-3" /> Director approval required
                    </span>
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
