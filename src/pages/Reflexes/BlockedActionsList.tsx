import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { BlockedAction } from './types';
import { Ban } from 'lucide-react';

interface BlockedActionsListProps {
  blockedActions: BlockedAction[];
}

export function BlockedActionsList({ blockedActions }: BlockedActionsListProps) {
  return (
    <Card variant="glass" className="p-4 space-y-3 font-mono text-xs">
      <div className="flex items-center justify-between pb-2 border-b border-white/5">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200 flex items-center gap-2">
          <Ban className="w-4 h-4 text-rose-400" />
          Blocked Actions & Intercepted Calls
        </h2>
        <Badge variant="rose" size="sm">
          {blockedActions.length} BLOCKED
        </Badge>
      </div>

      <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
        {blockedActions.map((blk) => (
          <div
            key={blk.id}
            className="p-2.5 rounded-xl bg-slate-950/80 border border-rose-500/20 flex items-start justify-between gap-3 text-[11px]"
          >
            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-100">{blk.actor}</span>
                <span className="text-slate-500">• {blk.endpoint}</span>
              </div>
              <p className="text-rose-300 font-semibold">{blk.reason}</p>
              <div className="text-[10px] text-slate-500">{blk.blockedAt}</div>
            </div>
            <Badge variant="rose" size="sm">
              RISK: {blk.riskScore}/100
            </Badge>
          </div>
        ))}
      </div>
    </Card>
  );
}
