import { useState } from 'react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { TopicCandidate } from './types';
import { Sparkles, FilePlus2 } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import type { CommandRunResult } from '../../lib/controlPlaneCommands';

interface TopicCandidatesListProps {
  candidates: TopicCandidate[];
  onCreateDraft: (candidate: TopicCandidate) => Promise<CommandRunResult>;
  busyCandidateId: string | null;
}

export function TopicCandidatesList({ candidates, onCreateDraft, busyCandidateId }: TopicCandidatesListProps) {
  const [outcomes, setOutcomes] = useState<Record<string, CommandRunResult>>({});
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const handleCreateDraft = async (candidate: TopicCandidate) => {
    setErrors((current) => ({ ...current, [candidate.id]: '' }));
    try {
      const result = await onCreateDraft(candidate);
      setOutcomes((current) => ({ ...current, [candidate.id]: result }));
    } catch (error) {
      setErrors((current) => ({ ...current, [candidate.id]: error instanceof Error ? error.message : 'Draft creation failed' }));
    }
  };
  return (
    <Card variant="glass" className="p-4 space-y-3 font-mono text-xs">
      <div className="flex items-center justify-between pb-2 border-b border-white/5">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200 flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-cyan-400" />
          Scored Topic Candidates & Engagement Predictions
        </h2>
        <Badge variant="cyan" size="sm">
          {candidates.length} CANDIDATES
        </Badge>
      </div>

      <div className="space-y-2.5">
        {candidates.map((cand) => (
          <div
            key={cand.id}
            className="p-3.5 rounded-xl bg-slate-950/80 border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-cyan-500/30 transition-colors"
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-100">{cand.topic}</span>
                {cand.suggestedByAI && (
                  <Badge variant="purple" size="sm">
                    AI GENERATED
                  </Badge>
                )}
              </div>
              <div className="flex items-center gap-4 text-[11px] text-slate-400">
                <span>
                  Backend engagement prediction:{' '}
                  <span className="text-emerald-400 font-bold">{cand.predictedEngagement == null ? 'Not provided' : cand.predictedEngagement}</span>
                </span>
                <span>
                  Quality Score:{' '}
                  <span className="text-cyan-300 font-bold">{cand.qualityScore == null ? 'Not provided' : `${cand.qualityScore}/100`}</span>
                </span>
                <span>
                  Viral Potential:{' '}
                  <span className="text-amber-400 font-bold">{cand.viralScore == null ? 'Not provided' : `${cand.viralScore}/100`}</span>
                </span>
              </div>
            </div>

            <div className="flex min-w-[150px] flex-col items-stretch gap-2">
              <Button size="sm" variant="outline" disabled={Boolean(busyCandidateId)} onClick={() => void handleCreateDraft(cand)} leftIcon={<FilePlus2 className="h-3.5 w-3.5" />}>
                {busyCandidateId === cand.id ? 'Creating draft…' : 'Create draft'}
              </Button>
              {outcomes[cand.id] && <div role="status" className="text-[10px] leading-4 text-cyan-200">
                {outcomes[cand.id].lifecycle === 'completed' && outcomes[cand.id].verification === 'verified' ? 'Draft verified' : 'Request acknowledged · verification pending'}
                {outcomes[cand.id].transactionId && <span className="block break-all font-mono text-slate-500">TX {outcomes[cand.id].transactionId}</span>}
              </div>}
              {errors[cand.id] && <div role="alert" className="text-[10px] leading-4 text-rose-300">{errors[cand.id]}</div>}
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
