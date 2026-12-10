import { Card } from '../../components/ui/Card';
import { Heart, Zap, Clock } from 'lucide-react';

interface LiveHeartbeatPulseProps {
  beatCount: number | null;
  lastBeatTime: string | null;
  bpm: number | null;
  freshnessState: 'not-observed' | 'observed' | 'stale' | 'unavailable' | 'not-exposed';
}

export function LiveHeartbeatPulse({ beatCount, lastBeatTime, bpm, freshnessState }: LiveHeartbeatPulseProps) {
  const hasHeartbeatEvidence = bpm !== null;
  const isFresh = freshnessState === 'observed';

  return (
    <Card variant="glass" className="p-5 flex flex-col justify-between space-y-4 font-mono">
      <div className="flex items-center justify-between border-b border-white/5 pb-2">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
          <Heart className="w-4 h-4 text-rose-500 fill-rose-500/20" />
          Live Heartbeat Monitor
        </h2>
        <span className="text-xs text-rose-400 font-bold flex items-center gap-1">
          {hasHeartbeatEvidence && isFresh && <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />}
          {bpm === null ? 'UNKNOWN' : freshnessState === 'stale' ? `STALE · ${bpm} BPM` : `${bpm} BPM`}
        </span>
      </div>

      <div className="flex flex-col items-center justify-center py-4 relative">
        <div className="relative flex items-center justify-center w-36 h-36">
          {hasHeartbeatEvidence && isFresh && <div className="absolute inset-0 rounded-full bg-rose-500/10 animate-ping" />}
          {hasHeartbeatEvidence && isFresh && <div className="absolute inset-2 rounded-full bg-rose-500/20 animate-pulse" />}
          <div className="relative z-10 p-6 rounded-full bg-slate-950 border border-rose-500/40 shadow-[0_0_30px_rgba(244,63,94,0.3)] flex flex-col items-center justify-center text-center">
            <Heart className="w-8 h-8 text-rose-500 fill-rose-500/50" />
            <div className="text-lg font-black text-slate-100 mt-1">{bpm === null ? '—' : bpm}</div>
            <div className="text-[9px] text-slate-400 uppercase tracking-widest">BEATS / MIN</div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 pt-2 border-t border-white/5 text-xs">
        <div className="p-2.5 rounded-xl bg-slate-950/60 border border-white/5 space-y-1">
          <div className="text-[10px] text-slate-400 flex items-center gap-1">
            <Clock className="w-3 h-3 text-cyan-400" />
            LAST BEAT DELTA
          </div>
          <div className="text-sm font-bold text-slate-100">{lastBeatTime || '—'}</div>
        </div>

        <div className="p-2.5 rounded-xl bg-slate-950/60 border border-white/5 space-y-1">
          <div className="text-[10px] text-slate-400 flex items-center gap-1">
            <Zap className="w-3 h-3 text-emerald-400" />
            CUMULATIVE BEATS
          </div>
          <div className="text-sm font-bold text-slate-100">{beatCount === null ? '—' : beatCount.toLocaleString()}</div>
        </div>
      </div>
    </Card>
  );
}
