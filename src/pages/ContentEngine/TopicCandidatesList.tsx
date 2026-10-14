import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { TopicCandidate } from './types';
import { Sparkles, Plus, TrendingUp } from 'lucide-react';

interface TopicCandidatesListProps {
  candidates: TopicCandidate[];
  onAddToQueue: (topic: TopicCandidate) => void;
}

export function TopicCandidatesList({ candidates, onAddToQueue }: TopicCandidatesListProps) {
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
                  Predicted Reach:{' '}
                  <span className="text-emerald-400 font-bold">{cand.predictedEngagement}</span>
                </span>
                <span>
                  Quality Score:{' '}
                  <span className="text-cyan-300 font-bold">{cand.qualityScore}/100</span>
                </span>
                <span>
                  Viral Potential:{' '}
                  <span className="text-amber-400 font-bold">{cand.viralScore}/100</span>
                </span>
              </div>
            </div>

            <Button
              onClick={() => onAddToQueue(cand)}
              variant="outline"
              size="sm"
              icon={<Plus className="w-3.5 h-3.5 text-cyan-400" />}
            >
              Add to Queue
            </Button>
          </div>
        ))}
      </div>
    </Card>
  );
}
