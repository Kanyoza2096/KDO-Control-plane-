import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { AwaitingTelemetry } from '../../components/ui/AwaitingTelemetry';
import { BrandHealthMetric } from './types';
import { HeartPulse, ArrowUpRight, ArrowDownRight, Minus } from 'lucide-react';

interface BrandHealthScoresProps { brands: BrandHealthMetric[]; }

export function BrandHealthScores({ brands }: BrandHealthScoresProps) {
  return (
    <Card variant="glass" className="p-4 space-y-3 font-mono text-xs">
      <div className="flex items-center justify-between pb-2 border-b border-white/5">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200 flex items-center gap-2">
          <HeartPulse className="w-4 h-4 text-emerald-400" /> Brand Health Index & Sentiment Scores
        </h2>
        <Badge variant={brands.length ? 'cyan' : 'secondary'} size="sm">{brands.length} OBSERVED</Badge>
      </div>
      {!brands.length ? <AwaitingTelemetry label="No brand health evidence observed" detail="Scores and trends remain unavailable until the backend supplies them." /> : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {brands.map((b, i) => (
            <div key={i} className="p-3.5 rounded-xl bg-slate-950/80 border border-white/10 space-y-3 hover:border-cyan-500/30 transition-colors">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-slate-100 text-sm">{b.brandName}</span>
                <div className="flex items-center gap-1 font-bold text-slate-200 text-sm">
                  {b.overallScore != null ? `${b.overallScore}/100` : '—'}
                  {b.trend === 'up' ? <ArrowUpRight className="w-4 h-4 text-emerald-400" /> : b.trend === 'down' ? <ArrowDownRight className="w-4 h-4 text-rose-400" /> : b.trend === 'stable' ? <Minus className="w-4 h-4 text-slate-400" /> : <span title="Trend unknown" className="inline-grid h-4 w-4 place-items-center rounded-full border border-slate-500/40 text-[10px] text-slate-500">?</span>}
                </div>
              </div>
              <div className="space-y-1.5 text-[11px] text-slate-400">
                <div className="flex justify-between"><span>Sentiment Score</span><span className="text-slate-200 font-semibold">{b.sentimentScore != null ? `${b.sentimentScore}% Positive` : '—'}</span></div>
                <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">{b.sentimentScore != null && <div className="bg-emerald-400 h-full rounded-full" style={{ width: `${Math.min(100, Math.max(0, b.sentimentScore))}%` }} />}</div>
                <div className="flex justify-between pt-1"><span>Engagement Score</span><span className="text-cyan-300 font-semibold">{b.engagementScore != null ? `${b.engagementScore}/100` : '—'}</span></div>
                <div className="flex justify-between"><span>Reach Score</span><span className="text-purple-300 font-semibold">{b.reachScore != null ? `${b.reachScore}/100` : '—'}</span></div>
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
