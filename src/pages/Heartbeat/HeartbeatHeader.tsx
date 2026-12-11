import { Badge } from '../../components/ui/Badge';
import { Heart } from 'lucide-react';

interface HeartbeatHeaderProps {
  beatCount: number | null;
  lastBeatTime: string | null;
  freshnessState: 'not-observed' | 'observed' | 'stale' | 'unavailable' | 'not-exposed';
}

export function HeartbeatHeader({ beatCount, lastBeatTime, freshnessState }: HeartbeatHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2 font-mono">
          <Heart className="w-5 h-5 text-rose-500 fill-rose-500/20 animate-pulse" />
          KEEPALIVE HEARTBEAT ENGINE
        </h1>
        <p className="text-xs text-slate-400 font-mono mt-0.5">
          High-frequency pulse diagnostics, sub-millisecond RPC pings, and cluster heartbeat graphs
        </p>
      </div>

      <div className="flex items-center gap-3">
        <Badge variant={freshnessState === 'observed' ? 'success' : freshnessState === 'stale' ? 'warning' : 'default'} size="md">
          {freshnessState === 'stale' ? 'LAST OBSERVED BEAT: ' : 'LAST BEAT: '}{lastBeatTime || '—'}
        </Badge>
        <Badge variant="cyan" size="md">
          {beatCount === null ? '—' : beatCount.toLocaleString()} TOTAL BEATS
        </Badge>
      </div>
    </div>
  );
}
