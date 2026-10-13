import { Badge } from '../../components/ui/Badge';
import { Search } from 'lucide-react';

interface CompetitorsHeaderProps { count?: number; }

export function CompetitorsHeader({ count = 0 }: CompetitorsHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2 font-mono">
          <Search className="w-5 h-5 text-cyan-400" />
          COMPETITOR INTELLIGENCE & MARKET GAPS
        </h1>
        <p className="text-xs text-slate-400 font-mono mt-0.5">
          Share of voice monitoring, content gap detection, strategic positioning, and opportunity feed
        </p>
      </div>

      <Badge variant="cyan" size="md">
        {count} COMPETITORS TRACKED
      </Badge>
    </div>
  );
}
