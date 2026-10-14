import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { PostingTimeCell } from './types';
import { Clock } from 'lucide-react';

interface BestPostingTimesMatrixProps {
  cells: PostingTimeCell[];
}

export function BestPostingTimesMatrix({ cells }: BestPostingTimesMatrixProps) {
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const hours = ['08:00', '12:00', '16:00', '20:00'];

  return (
    <Card variant="glass" className="p-4 space-y-3 font-mono text-xs">
      <div className="flex items-center justify-between pb-2 border-b border-white/5">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200 flex items-center gap-2">
          <Clock className="w-4 h-4 text-cyan-400" />
          Optimal Posting Windows Matrix
        </h2>
        <div className="flex items-center gap-3 text-[10px] text-slate-400">
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded bg-emerald-500/80 border border-emerald-400" /> Peak
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded bg-cyan-500/40 border border-cyan-400/40" /> Moderate
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded bg-slate-800" /> Off-Peak
          </span>
        </div>
      </div>

      <div className="overflow-x-auto">
        <div className="min-w-[480px] space-y-2">
          {days.map((day) => (
            <div key={day} className="flex items-center gap-2 text-[11px]">
              <span className="w-10 font-bold text-slate-300">{day}</span>
              <div className="flex-1 grid grid-cols-4 gap-2">
                {hours.map((hour) => {
                  const cell = cells.find((c) => c.day === day && c.hour === hour);
                  const score = cell && typeof cell.score === 'number' ? cell.score : null;
                  const isPeak = Boolean(cell?.isOptimal);

                  return (
                    <div
                      key={hour}
                      className={`p-2 rounded-xl text-center border transition-all ${
                        isPeak
                          ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300 font-bold shadow-[0_0_12px_rgba(16,185,129,0.2)]'
                          : score !== null && score > 60
                          ? 'bg-cyan-500/10 border-cyan-500/30 text-cyan-300'
                          : 'bg-slate-950/60 border-white/5 text-slate-500'
                      }`}
                    >
                      <div>{hour}</div>
                      <div className="text-[10px]">{score === null ? '—' : `${score}% score`}</div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
}
