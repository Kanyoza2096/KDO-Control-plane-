import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Gauge } from '../../components/charts/Gauge';
import { AwaitingTelemetry } from '../../components/ui/AwaitingTelemetry';
import { useStore } from '../../store/useStore';
import { Award } from 'lucide-react';

export function ConsensusMeter() {
  const activeProposal = useStore((s) => s.activeProposal);
  const councilMembers = useStore((s) => s.councilMembers);

  if (!activeProposal) {
    return (
      <Card className="h-full flex flex-col">
        <div className="flex items-center gap-2 mb-2">
          <Award className="w-4 h-4 text-purple-400" />
          <h3 className="text-sm font-bold font-mono text-white tracking-wide uppercase">
            Consensus meter
          </h3>
        </div>
        <AwaitingTelemetry
          label="No active proposal"
          className="border-0 bg-transparent py-10"
        />
      </Card>
    );
  }

  const approvals = councilMembers.filter((m) => m.status === 'voted_approve').length;
  const rejects = councilMembers.filter((m) => m.status === 'voted_reject').length;
  const deliberating = councilMembers.filter((m) => m.status === 'deliberating').length;
  const recordedVotes = approvals + rejects;
  const pct =
    typeof activeProposal.approvalPercentage === 'number'
      ? activeProposal.approvalPercentage
      : recordedVotes > 0
        ? Math.round((approvals / recordedVotes) * 100)
        : null;

  return (
    <Card className="h-full flex flex-col items-center">
      <div className="w-full flex items-center justify-between mb-1">
        <div className="flex items-center gap-2">
          <Award className="w-4 h-4 text-purple-400" />
          <h3 className="text-sm font-bold font-mono text-white tracking-wide uppercase">
            Consensus meter
          </h3>
        </div>
        <Badge
          variant={pct != null && pct >= 75 ? 'success' : 'warning'}
          size="sm"
        >
          {pct != null && pct >= 75 ? 'QUORUM MET' : 'PENDING'}
        </Badge>
      </div>

      <div className="py-2">
        {pct == null ? (
          <AwaitingTelemetry label="Consensus unavailable" detail="No recorded vote evidence or backend approval percentage" className="border-0 bg-transparent py-8" />
        ) : (
          <Gauge
            value={pct}
            max={100}
            label="CONSENSUS"
            statusLabel={pct >= 75 ? 'SUPERMAJORITY' : 'DELIBERATING'}
            color={pct >= 75 ? '#10b981' : '#a855f7'}
            size={160}
            strokeWidth={12}
          />
        )}
      </div>

      <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-800 text-center font-mono text-xs w-full">
        <div className="p-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
          <div className="text-emerald-400 font-bold">{approvals || '—'}</div>
          <div className="text-[10px] text-slate-400">APPROVE</div>
        </div>
        <div className="p-1.5 rounded-lg bg-amber-500/10 border border-amber-500/20">
          <div className="text-amber-400 font-bold">{deliberating || '—'}</div>
          <div className="text-[10px] text-slate-400">PENDING</div>
        </div>
        <div className="p-1.5 rounded-lg bg-rose-500/10 border border-rose-500/20">
          <div className="text-rose-400 font-bold">{rejects || '—'}</div>
          <div className="text-[10px] text-slate-400">REJECT</div>
        </div>
      </div>
    </Card>
  );
}
