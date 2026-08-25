import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { useStore } from '../../store/useStore';
import { Users, ThumbsUp, ThumbsDown } from 'lucide-react';

export function CouncilMemberGrid() {
  const { councilMembers, castVote } = useStore();

  return (
    <Card className="h-full justify-between">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Users className="w-4 h-4 text-purple-400" />
          <h3 className="text-sm font-bold font-mono text-white tracking-wide uppercase">
            Autonomous Council Members
          </h3>
        </div>
        <Badge variant="purple" size="sm">
          {councilMembers.length} SEATS ACTIVE
        </Badge>
      </div>

      <div className="space-y-2.5 overflow-y-auto max-h-[260px] pr-1">
        {councilMembers.map((member) => (
          <div
            key={member.id}
            className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800 hover:border-purple-500/40 text-xs font-mono transition-all"
          >
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <div className="flex items-center gap-2.5">
                <img
                  src={member.avatar}
                  alt={member.name}
                  referrerPolicy="no-referrer"
                  className="w-7 h-7 rounded-lg object-cover border border-purple-500/30"
                />
                <div>
                  <div className="font-bold text-slate-100">{member.name}</div>
                  <div className="text-[10px] text-slate-400">{member.role}</div>
                </div>
              </div>

              <Badge
                variant={
                  member.status === 'voted_approve'
                    ? 'success'
                    : member.status === 'voted_reject'
                    ? 'error'
                    : 'warning'
                }
                size="sm"
              >
                {member.status.replace('voted_', '').toUpperCase()}
              </Badge>
            </div>

            {member.comment && (
              <p className="text-[11px] text-slate-300 bg-[#090d16] p-2 rounded-lg border border-slate-800/80 mb-2 leading-relaxed">
                &ldquo;{member.comment}&rdquo;
              </p>
            )}

            <div className="flex items-center justify-between pt-1 text-[10px] text-slate-400 border-t border-slate-800/60">
              <div className="flex items-center gap-2">
                <span>REP: <strong className="text-slate-200">{member.reputationScore}</strong></span>
                <span>CONF: <strong className="text-cyan-400">{member.confidence}%</strong></span>
              </div>

              <div className="flex items-center gap-1.5">
                <Button
                  size="sm"
                  variant={member.status === 'voted_approve' ? 'primary' : 'outline'}
                  onClick={() => castVote(member.id, 'voted_approve')}
                  className="text-[10px] px-2 py-0.5"
                >
                  <ThumbsUp className="w-2.5 h-2.5 mr-1" /> Approve
                </Button>
                <Button
                  size="sm"
                  variant={member.status === 'voted_reject' ? 'danger' : 'outline'}
                  onClick={() => castVote(member.id, 'voted_reject')}
                  className="text-[10px] px-2 py-0.5"
                >
                  <ThumbsDown className="w-2.5 h-2.5 mr-1" /> Reject
                </Button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="pt-2 border-t border-slate-800 text-[10px] font-mono text-slate-500 flex justify-between">
        <span>ZK-SIGNATURE SCHEME: ED25519</span>
        <span>NONCE: #0948-B</span>
      </div>
    </Card>
  );
}
