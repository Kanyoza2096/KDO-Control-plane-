import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { DecisionHistoryItem } from './types';
import { GitCommit } from 'lucide-react';

interface DecisionHistoryLogProps {
  decisions: DecisionHistoryItem[];
}

export function DecisionHistoryLog({ decisions }: DecisionHistoryLogProps) {
  return (
    <Card variant="glass" className="p-4 space-y-3 font-mono text-xs">
      <div className="flex items-center justify-between pb-2 border-b border-white/5">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200 flex items-center gap-2">
          <GitCommit className="w-4 h-4 text-cyan-400" />
          Autonomous Condition Decision History
        </h2>
        <Badge variant="cyan" size="sm">
          {decisions.length} DECISIONS RECORDED
        </Badge>
      </div>

      <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
        {decisions.map((dec) => (
          <div
            key={dec.id}
            className="p-2.5 rounded-xl bg-slate-950/80 border border-white/5 flex items-start justify-between gap-3 text-[11px]"
          >
            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-100">{dec.ruleTrigger}</span>
                <span className="text-slate-500">• {dec.timestamp}</span>
              </div>
              <p className="text-cyan-300">{dec.decision}</p>
            </div>
            <Badge variant="success" size="sm">
              Impact: +{dec.impactScore}%
            </Badge>
          </div>
        ))}
      </div>
    </Card>
  );
}
