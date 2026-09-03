import { Badge } from '../../components/ui/Badge';
import { TrendingUp } from 'lucide-react';

interface PredictionsHeaderProps {
  accuracy: number | null;
}

export function PredictionsHeader({ accuracy }: PredictionsHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2 font-mono">
          <TrendingUp className="w-5 h-5 text-emerald-400" />
          EXPERIMENTS / PREDICTIONS
        </h1>
        <p className="text-xs text-slate-400 font-mono mt-0.5">
          Forecasts from backend — accuracy badge only when reported
        </p>
      </div>

      <Badge variant={accuracy != null ? 'success' : 'default'} size="md">
        {accuracy != null ? `ACCURACY: ${accuracy}%` : 'ACCURACY: —'}
      </Badge>
    </div>
  );
}
