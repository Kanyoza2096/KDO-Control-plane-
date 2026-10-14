import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Proposal } from './types';
import { ThumbsUp, ThumbsDown, Vote, CheckCircle2 } from 'lucide-react';

interface ProposalListProps {
  proposals: Proposal[];
  onVote: (id: string, type: 'yes' | 'no') => void;
}

export function ProposalList({ proposals, onVote }: ProposalListProps) {
  return (
    <Card variant="glass" className="p-4 space-y-4 font-mono text-xs">
      <div className="flex items-center justify-between border-b border-white/5 pb-2">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200 flex items-center gap-2">
          <Vote className="w-4 h-4 text-cyan-400" />
          Active Governance RFC Ballots
        </h2>
        <Badge variant="cyan" size="sm">
          {proposals.length} BALLOTS OPEN
        </Badge>
      </div>

      <div className="space-y-3">
        {proposals.map((p) => {
          const total = p.votesYes + p.votesNo;
          const yesPct = Math.round((p.votesYes / (total || 1)) * 100);

          return (
            <div
              key={p.id}
              className="p-4 rounded-xl bg-white/5 border border-white/5 space-y-3 hover:border-white/10 transition-colors"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="text-cyan-400 font-bold text-sm">{p.id}</span>
                    <span className="text-slate-100 font-semibold">{p.title}</span>
                  </div>
                  <span className="text-[11px] text-slate-500">Proposed by {p.author}</span>
                </div>

                <Badge variant={p.status === 'PASSED' ? 'success' : 'cyan'}>
                  {p.status}
                </Badge>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[11px] text-slate-400">
                  <span>Quorum Progress (Threshold: {p.quorum}%)</span>
                  <span className="text-emerald-400 font-bold">{yesPct}% Affirmative ({total} Votes)</span>
                </div>
                <div className="h-1.5 bg-slate-900 rounded-full overflow-hidden">
                  <div style={{ width: `${yesPct}%` }} className="h-full bg-emerald-400 rounded-full" />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-white/5">
                <Button size="sm" variant="secondary" onClick={() => onVote(p.id, 'no')} icon={<ThumbsDown className="w-3.5 h-3.5" />}>
                  Vote No ({p.votesNo})
                </Button>
                <Button size="sm" variant="primary" onClick={() => onVote(p.id, 'yes')} icon={<ThumbsUp className="w-3.5 h-3.5" />}>
                  Vote Yes ({p.votesYes})
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
