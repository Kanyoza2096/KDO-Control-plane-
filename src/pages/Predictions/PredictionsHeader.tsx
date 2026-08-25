import { Badge } from '../../components/ui/Badge';
import { TrendingUp } from 'lucide-react';

interface PredictionsHeaderProps {
  accuracy: number;
}

export function PredictionsHeader({ accuracy }: PredictionsHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2 font-mono">
          <TrendingUp className="w-5 h-5 text-emerald-400" />
          PREDICTIVE ANALYTICS & TIMING MATRIX
        </h1>
        <p className="text-xs text-slate-400 font-mono mt-0.5">
          AI engagement forecast models, optimal audience activity windows, and historical accuracy validation
        </p>
      </div>

      <Badge variant="success" size="md">
        HISTORICAL ACCURACY: {accuracy}%
      </Badge>
    </div>
  );
}
