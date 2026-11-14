import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { AwaitingTelemetry } from '../../components/ui/AwaitingTelemetry';
import { BrandHealthMetric } from './types';
import { HeartPulse, ArrowUpRight, ArrowDownRight, Minus } from 'lucide-react';

interface BrandHealthScoresProps {
  brands: BrandHealthMetric[];
  engineStatus?: string | null;
  conditions?: any[];
}

export function BrandHealthScores({ brands, engineStatus, conditions = [] }: BrandHealthScoresProps) {
  const status = engineStatus?.trim() || 'UNKNOWN';
  const statusVariant = /healthy|ready|active|ok/i.test(status) ? 'success' : /degrad|error|fail|unavailable/i.test(status) ? 'warning' : 'secondary';
  return (
    <div className="grid grid-cols-1 gap-3 xl:grid-cols-5">
      <Card variant="glass" className="p-4 space-y-3 xl:col-span-2">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200 flex items-center gap-2"><HeartPulse className="w-4 h-4 text-emerald-400"/> Condition Engine Health</h2>
          <Badge variant={statusVariant} size="sm">{status}</Badge>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-xl border border-white/[.07] bg-black/15 p-3"><div className="text-[9px] uppercase tracking-wider text-slate-500">Conditions reported</div><div className="mt-1 text-2xl font-semibold text-white tabular-nums">{conditions.length}</div></div>
          <div className="rounded-xl border border-white/[.07] bg-black/15 p-3"><div className="text-[9px] uppercase tracking-wider text-slate-500">Brand score sets</div><div className="mt-1 text-2xl font-semibold text-white tabular-nums">{brands.length}</div></div>
        </div>
        {conditions.length ? <div className="grid gap-2 sm:grid-cols-2">
          {conditions.map((condition, index) => {
            const name = condition?.name ?? condition?.condition ?? condition?.id ?? ('Condition ' + (index + 1));
            const state = condition?.status ?? condition?.state ?? condition?.health ?? 'UNKNOWN';
            return <div key={String(condition?.id ?? name)} className="min-w-0 rounded-xl border border-white/[.07] bg-black/15 p-3">
              <div className="break-words text-xs font-semibold text-slate-200">{String(name)}</div>
              <div className="mt-1 text-[10px] uppercase tracking-wider text-slate-500">{String(state)}</div>
            </div>;
          })}
        </div> : <AwaitingTelemetry label="No individual conditions reported" detail="The health endpoint returned no condition records."/>}
      </Card>
      <Card variant="glass" className="p-4 space-y-3 xl:col-span-3">
        <div className="flex items-center justify-between pb-2 border-b border-white/5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200">Brand health and sentiment evidence</h2>
          <Badge variant={brands.length ? 'cyan' : 'secondary'} size="sm">{brands.length} BRANDS</Badge>
        </div>
        {!brands.length ? <AwaitingTelemetry label="No brand-level scores exposed by this endpoint" detail="Condition health is shown separately. Brand sentiment, reach and engagement remain unknown until a brand-scoped score source is connected."/> : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 2xl:grid-cols-3">
            {brands.map((b, i) => (
              <div key={i} className="min-w-0 rounded-xl border border-white/10 bg-slate-950/80 p-3.5 space-y-3">
                <div className="flex items-center justify-between gap-2"><span className="break-words font-bold text-slate-100 text-sm">{b.brandName}</span><div className="flex items-center gap-1 font-bold text-slate-200 text-sm">{b.overallScore != null ? (b.overallScore + '/100') : '—'}{b.trend === 'up' ? <ArrowUpRight className="w-4 h-4 text-emerald-400"/> : b.trend === 'down' ? <ArrowDownRight className="w-4 h-4 text-rose-400"/> : b.trend === 'stable' ? <Minus className="w-4 h-4 text-slate-400"/> : <span title="Trend unknown" className="inline-grid h-4 w-4 place-items-center rounded-full border border-slate-500/40 text-[10px] text-slate-500">?</span>}</div></div>
                <div className="space-y-1.5 text-[11px] text-slate-400">
                  <div className="flex justify-between"><span>Sentiment</span><span className="text-slate-200 font-semibold">{b.sentimentScore != null ? (b.sentimentScore + '%') : '—'}</span></div>
                  <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">{b.sentimentScore != null && <div className="bg-emerald-400 h-full rounded-full" style={{width:(Math.min(100,Math.max(0,b.sentimentScore)) + '%')}}/>}</div>
                  <div className="flex justify-between"><span>Engagement</span><span className="text-cyan-300 font-semibold">{b.engagementScore != null ? b.engagementScore : '—'}</span></div>
                  <div className="flex justify-between"><span>Reach</span><span className="text-purple-300 font-semibold">{b.reachScore != null ? b.reachScore : '—'}</span></div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
