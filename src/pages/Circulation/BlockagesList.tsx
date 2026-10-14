import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { BlockageItem } from './types';
import { AlertCircle, CheckCircle2, Wrench, ShieldAlert } from 'lucide-react';

interface BlockagesListProps {
  blockages: BlockageItem[];
  onClearBlockage: (id: string) => void;
}

export function BlockagesList({ blockages, onClearBlockage }: BlockagesListProps) {
  return (
    <Card variant="glass" className="p-4 space-y-3 font-mono text-xs">
      <div className="flex items-center justify-between pb-2 border-b border-white/5">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200 flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 text-amber-400" />
          Active Circulation Blockages & Bottlenecks
        </h2>
        <Badge variant={blockages.length > 0 ? 'warning' : 'success'} size="sm">
          {blockages.length} DETECTED
        </Badge>
      </div>

      {blockages.length === 0 ? (
        <div className="p-6 text-center text-slate-400 bg-slate-950/40 rounded-xl border border-white/5 space-y-2">
          <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto opacity-80" />
          <p className="font-bold text-slate-200">All System Arteries Unblocked</p>
          <p className="text-[11px] text-slate-500">
            No active blockage records are currently reported by the backend.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {blockages.map((blockage) => (
            <div
              key={blockage.id}
              className="p-3.5 rounded-xl bg-slate-950/80 border border-amber-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-amber-500/40 transition-colors"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="p-1 rounded bg-amber-500/10 text-amber-400">
                    <AlertCircle className="w-3.5 h-3.5" />
                  </span>
                  <span className="font-bold text-slate-100">{blockage.subsystem}</span>
                  <Badge variant="warning" size="sm">
                    {blockage.impactScore == null ? 'Impact: UNKNOWN' : `Impact: -${blockage.impactScore}% Flow`}
                  </Badge>
                </div>
                <p className="text-[11px] text-slate-400">{blockage.description}</p>
                <div className="text-[10px] text-slate-500">
                  Detected: {blockage.blockedAt}
                </div>
              </div>

              <Button
                onClick={() => onClearBlockage(blockage.id)}
                variant="outline"
                size="sm"
                icon={<Wrench className="w-3.5 h-3.5 text-cyan-400" />}
              >
                Flush Bottleneck
              </Button>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
