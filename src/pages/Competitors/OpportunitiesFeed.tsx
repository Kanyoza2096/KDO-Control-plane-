import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { OpportunityItem } from './types';
import { Sparkles } from 'lucide-react';

interface OpportunitiesFeedProps {
  opportunities: OpportunityItem[];
}

export function OpportunitiesFeed({ opportunities }: OpportunitiesFeedProps) {
  return (
    <Card variant="glass" className="p-4 space-y-3 font-mono text-xs">
      <div className="flex items-center justify-between pb-2 border-b border-white/5">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200 flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-purple-400" />
          High-Impact Strategic Opportunities
        </h2>
        <Badge variant="purple" size="sm">
          BACKEND OPPORTUNITIES
        </Badge>
      </div>

      <div className="space-y-2">
        {opportunities.map((opp) => (
          <div key={opp.id} className="p-3 rounded-xl bg-slate-950/80 border border-white/5 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-100">{opp.title}</span>
              <Badge variant="success" size="sm">
                {opp.impactScore == null ? 'IMPACT UNKNOWN' : `+${opp.impactScore}% Impact`}
              </Badge>
            </div>
            <p className="text-[11px] text-slate-400">{opp.description}</p>
            <div className="text-[10px] text-cyan-400 font-semibold uppercase">
              Time Sensitivity: {opp.timeSensitivity ? opp.timeSensitivity.replace('_', ' ') : 'UNKNOWN'}
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
