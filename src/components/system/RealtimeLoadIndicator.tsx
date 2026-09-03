import type { ReactNode } from 'react';
import { Activity, ArrowDownToLine, Gauge } from 'lucide-react';
import { cn } from '../../lib/utils';
import { useRealtimeBackpressureStore } from '../../store/useRealtimeBackpressureStore';

export function RealtimeLoadIndicator() {
  const queued = useRealtimeBackpressureStore((state) => state.queued);
  const dropped = useRealtimeBackpressureStore((state) => state.dropped);
  const coalesced = useRealtimeBackpressureStore((state) => state.coalesced);
  const processed = useRealtimeBackpressureStore((state) => state.processed);
  const saturated = useRealtimeBackpressureStore((state) => state.saturated);

  const ratio = Math.min(1, queued / 2_000);

  return (
    <section
      aria-label="Realtime rendering load"
      className="rounded-xl border border-white/10 bg-[#080c14] p-3"
    >
      <div className="flex items-center gap-2">
        <Gauge className={cn('h-4 w-4', saturated ? 'text-amber-300' : 'text-cyan-300')} aria-hidden="true" />
        <div className="font-mono text-[9px] font-bold tracking-[0.14em] text-slate-300">
          REALTIME LOAD
        </div>
        <div className="ml-auto font-mono text-[8px] text-slate-600">
          {queued.toLocaleString()} QUEUED
        </div>
      </div>

      <div
        className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/5"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(ratio * 100)}
        aria-label="Realtime queue utilization"
      >
        <div
          className={cn(
            'h-full origin-left transition-transform duration-150',
            saturated ? 'bg-amber-300' : 'bg-cyan-300',
          )}
          style={{ transform: `scaleX(${ratio})` }}
        />
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2">
        <Metric icon={<Activity className="h-3 w-3" />} label="PROCESSED" value={processed} />
        <Metric icon={<ArrowDownToLine className="h-3 w-3" />} label="COALESCED" value={coalesced} />
        <Metric icon={<ArrowDownToLine className="h-3 w-3" />} label="DROPPED" value={dropped} />
      </div>
    </section>
  );
}

function Metric({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: number;
}) {
  return (
    <div className="rounded-lg border border-white/5 bg-black/20 p-2">
      <div className="flex items-center gap-1 text-slate-600">{icon}<span className="font-mono text-[7px]">{label}</span></div>
      <div className="mt-1 font-mono text-xs text-slate-300">{value.toLocaleString()}</div>
    </div>
  );
}
