import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Target } from 'lucide-react';

export interface PredictionRow {
  channel: string;
  timeframe: string;
  predictedReach: number | null;
  confidence: number | null;
}

interface ConfidenceRadarCardProps {
  predictions: PredictionRow[];
}

export function ConfidenceRadarCard({ predictions }: ConfidenceRadarCardProps) {
  return (
    <Card variant="glass" className="p-4 space-y-3 font-mono text-xs">
      <div className="flex items-center justify-between pb-2 border-b border-white/5">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200 flex items-center gap-2">
          <Target className="w-4 h-4 text-purple-400" />
          Channel confidence
        </h2>
        <Badge variant="purple" size="sm">
          {predictions.length} CHANNELS
        </Badge>
      </div>

      <div className="space-y-3">
        {predictions.map((p, i) => (
          <div key={i} className="p-3 rounded-xl bg-slate-950/80 border border-white/5 space-y-2">
            <div className="flex items-center justify-between font-bold text-slate-100">
              <span>{p.channel}</span>
              <span className="text-cyan-400">
                {p.confidence != null ? `${p.confidence}%` : '—'}
              </span>
            </div>
            <div className="flex justify-between text-[11px] text-slate-400">
              <span>Timeframe: {p.timeframe || '—'}</span>
              <span className="text-emerald-400 font-semibold">
                {p.predictedReach != null
                  ? `${p.predictedReach.toLocaleString()} views`
                  : '— views'}
              </span>
            </div>
            {p.confidence != null ? (
              <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden" aria-label={`Confidence ${p.confidence}%`}>
                <div className="bg-purple-400 h-full rounded-full" style={{ width: `${Math.min(100, Math.max(0, p.confidence))}%` }} />
              </div>
            ) : (
              <div className="text-[10px] text-slate-500">Confidence telemetry unavailable</div>
            )}
          </div>
        ))}
      </div>
    </Card>
  );
}
