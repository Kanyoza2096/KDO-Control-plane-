import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { CompetitorItem } from './types';
import { Users } from 'lucide-react';

interface CompetitorListTableProps {
  competitors: CompetitorItem[];
}

export function CompetitorListTable({ competitors }: CompetitorListTableProps) {
  return (
    <Card variant="glass" className="p-4 space-y-3 font-mono text-xs">
      <div className="flex items-center justify-between pb-2 border-b border-white/5">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200 flex items-center gap-2">
          <Users className="w-4 h-4 text-cyan-400" />
          Competitor Share of Voice & Growth
        </h2>
        <Badge variant="cyan" size="sm">
          MARKET TRACKER
        </Badge>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-white/10 text-slate-400 text-[11px]">
              <th className="pb-2 font-medium">COMPETITOR</th>
              <th className="pb-2 font-medium">SHARE OF VOICE</th>
              <th className="pb-2 font-medium">GROWTH</th>
              <th className="pb-2 font-medium">CADENCE</th>
              <th className="pb-2 font-medium text-right">THREAT LEVEL</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {competitors.map((comp) => (
              <tr key={comp.id} className="hover:bg-white/[0.02] transition-colors">
                <td className="py-2.5 font-bold text-slate-200">{comp.name}</td>
                <td className="py-2.5 text-cyan-300 font-semibold">{comp.shareOfVoice == null ? 'UNKNOWN' : `${comp.shareOfVoice}%`}</td>
                <td className="py-2.5 text-emerald-400">{comp.followerGrowth || 'UNKNOWN'}</td>
                <td className="py-2.5 text-slate-400">{comp.postFrequency}</td>
                <td className="py-2.5 text-right">
                  <Badge
                    variant={
                      comp.threatLevel === 'high'
                        ? 'rose'
                        : comp.threatLevel === 'medium'
                        ? 'warning'
                        : comp.threatLevel === 'low'
                        ? 'success'
                        : 'secondary'
                    }
                    size="sm"
                  >
                    {comp.threatLevel ? comp.threatLevel.toUpperCase() : 'UNKNOWN'}
                  </Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
