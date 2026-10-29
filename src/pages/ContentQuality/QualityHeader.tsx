import { Badge } from '../../components/ui/Badge';
import { Award } from 'lucide-react';

interface QualityHeaderProps {
  avgScore: number | null;
}

export function QualityHeader({ avgScore }: QualityHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2 font-mono">
          <Award className="w-5 h-5 text-amber-400" />
          CONTENT QUALITY ASSESSMENT & AUDIT
        </h1>
        <p className="text-xs text-slate-400 font-mono mt-0.5">
          5-Dimensional AI quality breakdown, readability metrics, tone compliance, and automated warning flags
        </p>
      </div>

      <Badge variant="amber" size="md">
        AVERAGE SCORE: {avgScore == null ? '—' : `${avgScore.toFixed(1)}/100`}
      </Badge>
    </div>
  );
}
