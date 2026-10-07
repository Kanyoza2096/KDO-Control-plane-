import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { GeneratedInsight } from './types';
import { Lightbulb, CheckCircle2 } from 'lucide-react';

interface InsightsGeneratedListProps {
  insights: GeneratedInsight[];
  onApplyInsight: (id: string) => void;
}

export function InsightsGeneratedList({ insights, onApplyInsight }: InsightsGeneratedListProps) {
  return (
    <Card variant="glass" className="p-4 space-y-3 font-mono text-xs">
      <div className="flex items-center justify-between pb-2 border-b border-white/5">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200 flex items-center gap-2">
          <Lightbulb className="w-4 h-4 text-amber-400" />
          Autonomous Insights Generated During Sleep Cycle
        </h2>
        <Badge variant="purple" size="sm">
          {insights.filter((i) => !i.applied).length} PENDING APPLICATION
        </Badge>
      </div>

      <div className="space-y-2.5">
        {insights.map((ins) => (
          <div
            key={ins.id}
            className="p-3.5 rounded-xl bg-slate-950/80 border border-purple-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-purple-500/40 transition-colors"
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-100">{ins.title}</span>
                <Badge variant="cyan" size="sm">
                  {ins.category}
                </Badge>
                <span className="text-[10px] text-purple-300 font-bold">
                  {ins.confidenceScore}% Confidence
                </span>
              </div>
              <p className="text-[11px] text-slate-400">{ins.description}</p>
              <div className="text-[10px] text-slate-500">Discovered: {ins.discoveredAt}</div>
            </div>

            {ins.applied ? (
              <Badge variant="success" size="sm" className="shrink-0 flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" /> APPLIED TO MODEL
              </Badge>
            ) : (
              <Button
                onClick={() => onApplyInsight(ins.id)}
                variant="primary"
                size="sm"
                className="shrink-0"
              >
                Apply Optimization
              </Button>
            )}
          </div>
        ))}
      </div>
    </Card>
  );
}
