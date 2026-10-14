import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { ContentGap } from './types';
import { Zap } from 'lucide-react';

interface ContentGapsCardProps {
  gaps: ContentGap[];
}

export function ContentGapsCard({ gaps }: ContentGapsCardProps) {
  return (
    <Card variant="glass" className="p-4 space-y-3 font-mono text-xs">
      <div className="flex items-center justify-between pb-2 border-b border-white/5">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200 flex items-center gap-2">
          <Zap className="w-4 h-4 text-amber-400" />
          Detected Market Content Gaps
        </h2>
        <Badge variant="amber" size="sm">
          {gaps.length} GAPS IDENTIFIED
        </Badge>
      </div>

      <div className="space-y-3">
        {gaps.map((gap) => (
          <div
            key={gap.id}
            className="p-3.5 rounded-xl bg-slate-950/80 border border-white/10 space-y-2 hover:border-amber-500/30 transition-colors"
          >
            <div className="flex items-center justify-between font-bold text-slate-100">
              <span>{gap.topic}</span>
              <span className="text-emerald-400">{gap.potentialTraffic} Traffic</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-[11px]">
              <div className="p-2 rounded bg-rose-500/10 border border-rose-500/20 text-rose-300">
                <span className="font-bold text-rose-400 block mb-0.5">Competitor Weakness:</span>
                {gap.competitorWeakness}
              </div>
              <div className="p-2 rounded bg-emerald-500/10 border border-emerald-500/20 text-emerald-300">
                <span className="font-bold text-emerald-400 block mb-0.5">Our Opportunity:</span>
                {gap.ourOpportunity}
              </div>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
