import { Card } from '../../components/ui/Card';
import { Gauge } from '../../components/charts/Gauge';
import { Badge } from '../../components/ui/Badge';
import { useStore } from '../../store/useStore';
import { Award } from 'lucide-react';

export function ConsensusMeter() {
  const { activeProposal, councilMembers } = useStore();

  const approvals = councilMembers.filter(m => m.status === 'voted_approve').length;
  const rejections = councilMembers.filter(m => m.status === 'voted_reject').length;
  const deliberating = councilMembers.filter(m => m.status === 'deliberating').length;

  return (
    <Card className="h-full justify-between">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <Award className="w-4 h-4 text-purple-400" />
          <h3 className="text-sm font-bold font-mono text-white tracking-wide uppercase">
            Consensus Meter
          </h3>
        </div>
        <Badge
          variant={activeProposal.approvalPercentage >= 75 ? 'success' : 'warning'}
          size="sm"
        >
          {activeProposal.approvalPercentage >= 75 ? 'QUORUM MET' : 'PENDING'}
        </Badge>
      </div>

      <div className="py-2">
        <Gauge
          value={activeProposal.approvalPercentage}
          max={100}
          label="CONSENSUS"
          statusLabel={activeProposal.approvalPercentage >= 75 ? 'SUPERMAJORITY' : 'DELIBERATING'}
          color={activeProposal.approvalPercentage >= 75 ? '#10b981' : '#a855f7'}
          size={160}
          strokeWidth={12}
        />
      </div>

      <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-800 text-center font-mono text-xs">
        <div className="p-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
          <div className="text-emerald-400 font-bold">{approvals}</div>
          <div className="text-[10px] text-slate-400">APPROVE</div>
        </div>
        <div className="p-1.5 rounded-lg bg-amber-500/10 border border-amber-500/20">
          <div className="text-amber-400 font-bold">{deliberating}</div>
          <div className="text-[10px] text-slate-400">PENDING</div>
        </div>
        <div className="p-1.5 rounded-lg bg-rose-500/10 border border-rose-500/20">
          <div className="text-rose-400 font-bold">{rejections}</div>
          <div className="text-[10px] text-slate-400">REJECT</div>
        </div>
      </div>
    </Card>
  );
}
