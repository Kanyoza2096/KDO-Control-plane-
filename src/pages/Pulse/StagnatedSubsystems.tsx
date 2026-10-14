import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { StagnatedSubsystem } from './types';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';

interface StagnatedSubsystemsProps {
  subsystems: StagnatedSubsystem[];
}

export function StagnatedSubsystems({ subsystems }: StagnatedSubsystemsProps) {
  return (
    <Card variant="glass" className="p-4 space-y-3 font-mono text-xs">
      <div className="flex items-center justify-between pb-2 border-b border-white/5">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-400" />
          Stagnated Subsystems
        </h2>
        <Badge variant={subsystems.length > 0 ? 'warning' : 'success'} size="sm">
          {subsystems.length} STAGNATED
        </Badge>
      </div>

      {subsystems.length === 0 ? (
        <div className="p-4 text-center text-slate-400 bg-slate-950/40 rounded-xl border border-white/5 space-y-1">
          <CheckCircle2 className="w-6 h-6 text-emerald-400 mx-auto" />
          <p className="font-bold text-slate-200 text-xs">No Stagnated Subsystems</p>
          <p className="text-[10px] text-slate-500">No stagnation rows are currently reported by the backend.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {subsystems.map((sub) => (
            <div
              key={sub.id}
              className="p-3 rounded-xl bg-slate-950/80 border border-amber-500/20 flex items-center justify-between gap-3"
            >
              <div className="space-y-0.5">
                <div className="font-bold text-slate-200">{sub.name}</div>
                <div className="text-[10px] text-slate-400">
                  Idle Duration: <span className="text-amber-400 font-bold">{sub.idleDurationSec == null ? '—' : `${sub.idleDurationSec}s`}</span> (Threshold: {sub.thresholdSec == null ? '—' : `${sub.thresholdSec}s`})
                </div>
                <div className="text-[10px] text-slate-500">Last heartbeat: {sub.lastHeartbeat}</div>
              </div>

              <div className="shrink-0 rounded-lg border border-white/5 bg-white/[0.02] px-2.5 py-2 text-right">
                <div className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Recovery</div>
                <div className="mt-0.5 text-[10px] text-slate-600">No governed wake command exposed</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
