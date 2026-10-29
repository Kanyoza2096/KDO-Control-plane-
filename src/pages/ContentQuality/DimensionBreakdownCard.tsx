import { Card } from '../../components/ui/Card';
import { QualityBreakdown } from './types';
import { Award } from 'lucide-react';

interface DimensionBreakdownCardProps {
  breakdown: QualityBreakdown;
  postTitle: string;
}

export function DimensionBreakdownCard({ breakdown, postTitle }: DimensionBreakdownCardProps) {
  const dimensions = [
    { label: 'Clarity & Readability', score: breakdown.clarity, color: 'bg-emerald-400' },
    { label: 'Predictive Engagement', score: breakdown.engagement, color: 'bg-cyan-400' },
    { label: 'Technical Accuracy', score: breakdown.accuracy, color: 'bg-purple-400' },
    { label: 'SEO & Search Optimization', score: breakdown.seoScore, color: 'bg-amber-400' },
    { label: 'Brand Tone Alignment', score: breakdown.toneAlignment, color: 'bg-emerald-400' },
  ];

  return (
    <Card variant="glass" className="p-4 space-y-3 font-mono text-xs">
      <div className="border-b border-white/5 pb-2">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200 flex items-center gap-2">
          <Award className="w-4 h-4 text-amber-400" />
          5-Dimension Quality Breakdown
        </h2>
        <p className="text-[11px] text-slate-400 truncate mt-0.5">&quot;{postTitle}&quot;</p>
      </div>

      <div className="space-y-3">
        {dimensions.map((dim, i) => (
          <div key={i} className="space-y-1">
            <div className="flex justify-between text-[11px] text-slate-300">
              <span>{dim.label}</span>
              <span className="font-bold">{dim.score == null ? 'UNKNOWN' : `${dim.score}/100`}</span>
            </div>
            <div className="w-full bg-slate-900 h-2 rounded-full overflow-hidden border border-white/5">
              <div
                className={`h-full rounded-full ${dim.color} ${dim.score == null ? 'opacity-0' : ''}`}
                style={{ width: `${dim.score == null ? 0 : Math.max(0, Math.min(100, dim.score))}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
