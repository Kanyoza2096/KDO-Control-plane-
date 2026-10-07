import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { TrendingUp } from 'lucide-react';
import { api } from '../../lib/apiClient';
import { useBackendQuery } from '../../hooks/useBackendQuery';
import { asList } from '../../components/ui/AwaitingTelemetry';

/** Pure projector — channel breakdown from analytics when available. */
export function ChannelPerformance() {
  const { data, isLoading, isError } = useBackendQuery(['analytics', 'posts-performance'], () =>
    api.getPostsPerformance()
  );

  const rows = asList(data, ['channels', 'items', 'data', 'performance']);

  return (
    <Card variant="glass" className="p-4 space-y-3 font-mono text-xs">
      <div className="flex items-center justify-between border-b border-white/5 pb-2">
        <div className="flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-emerald-400" />
          <span className="font-bold text-slate-200 uppercase tracking-wider">
            Channel performance
          </span>
        </div>
        <Badge variant={rows.length ? 'emerald' : 'secondary'} size="sm">
          {isLoading ? '…' : rows.length ? `${rows.length}` : 'NO DATA'}
        </Badge>
      </div>

      <div className="space-y-2">
        {isError && (
          <p className="text-slate-500 text-[11px]">Backend analytics unreachable</p>
        )}
        {!isLoading && !rows.length && !isError && (
          <p className="text-slate-500 text-[11px]">No channel breakdown from backend</p>
        )}
        {rows.map((ch: any, idx: number) => (
          <div
            key={ch.name || idx}
            className="p-2 rounded-lg bg-slate-950/60 border border-white/5 flex items-center justify-between"
          >
            <span className="text-slate-200">{ch.name || ch.channel || ch.platform || '—'}</span>
            <div className="flex items-center gap-3">
              <span className="text-cyan-300 font-bold">
                {ch.share ?? ch.impressions ?? ch.count ?? '—'}
              </span>
              <span className="text-slate-500 text-[10px]">{ch.growth ?? ch.status ?? ''}</span>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
