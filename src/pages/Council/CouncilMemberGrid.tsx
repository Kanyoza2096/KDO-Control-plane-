import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { AwaitingTelemetry } from '../../components/ui/AwaitingTelemetry';
import { useStore } from '../../store/useStore';
import { Users, ThumbsUp, ThumbsDown } from 'lucide-react';

export function CouncilMemberGrid() {
  const councilMembers = useStore((s) => s.councilMembers);
  const castVote = useStore((s) => s.castVote);
  const showToast = useStore((s) => s.showToast);
  const activeProposal = useStore((s) => s.activeProposal);

  const handleVote = async (memberId: string, vote: 'voted_approve' | 'voted_reject') => {
    try {
      await castVote(memberId, vote);
    } catch (err: any) {
      showToast(`Vote FAILED: ${err?.message || 'error'}`);
    }
  };

  return (
    <Card className="h-full flex flex-col">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Users className="w-4 h-4 text-purple-400" />
          <h3 className="text-sm font-bold font-mono text-white tracking-wide uppercase">
            Council members
          </h3>
        </div>
        <Badge variant="cyan" size="sm">
          {councilMembers.length || '—'} SEATED
        </Badge>
      </div>

      {councilMembers.length === 0 ? (
        <AwaitingTelemetry
          label="No council members"
          detail="Refresh Council header to load GET /council/members"
          className="border-0 bg-transparent py-10"
        />
      ) : (
        <div className="space-y-2 overflow-y-auto max-h-[340px] pr-1 flex-1">
          {councilMembers.map((member) => (
            <div
              key={member.id}
              className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800 text-xs font-mono"
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <div>
                  <div className="font-bold text-slate-100">{member.name}</div>
                  <div className="text-[10px] text-slate-400">{member.role}</div>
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
                  {String(member.status).replace('voted_', '').toUpperCase()}
                </Badge>
              </div>

              {member.comment && (
                <p className="text-[11px] text-slate-300 bg-[#090d16] p-2 rounded-lg border border-slate-800/80 mb-2">
                  “{member.comment}”
                </p>
              )}

              <div className="flex items-center justify-between pt-1 text-[10px] text-slate-400 border-t border-slate-800/60">
                <div className="flex items-center gap-2">
                  <span>
                    REP:{' '}
                    <strong className="text-slate-200">
                      {member.reputationScore != null ? member.reputationScore : '—'}
                    </strong>
                  </span>
                  <span>
                    CONF:{' '}
                    <strong className="text-cyan-400">
                      {member.confidence != null ? `${member.confidence}%` : '—'}
                    </strong>
                  </span>
                </div>

                {activeProposal && activeProposal.status === 'deliberating' && (
                  <div className="flex items-center gap-1.5">
                    <Button
                      size="sm"
                      variant={member.status === 'voted_approve' ? 'primary' : 'outline'}
                      onClick={() => handleVote(member.id, 'voted_approve')}
                      className="text-[10px] px-2 py-0.5"
                    >
                      <ThumbsUp className="w-2.5 h-2.5 mr-1" /> Approve
                    </Button>
                    <Button
                      size="sm"
                      variant={member.status === 'voted_reject' ? 'danger' : 'outline'}
                      onClick={() => handleVote(member.id, 'voted_reject')}
                      className="text-[10px] px-2 py-0.5"
                    >
                      <ThumbsDown className="w-2.5 h-2.5 mr-1" /> Reject
                    </Button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
