import { MOTION } from '../../../lib/motion';
import { STATE, type StateTone } from '../../../lib/state-colors';
import { cn } from '../../../lib/utils';

interface SystemPostureProps {
  tone: StateTone;
  label: string;
  detail?: string;
  uptimePct?: number | null;
  sinceLabel?: string;
}

export function SystemPosture({
  tone,
  label,
  detail,
  uptimePct,
  sinceLabel,
}: SystemPostureProps) {
  const visual = STATE[tone];
  const breathDuration =
    tone === 'healthy'
      ? MOTION.breathHealthyMs
      : tone === 'degraded'
        ? MOTION.breathDegradedMs
        : 0;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={`System posture: ${label}. ${detail ?? ''}`}
      className={cn(
        'relative flex flex-col justify-between rounded-xl border px-5 py-4',
        'col-span-2 lg:col-span-1',
        visual.border,
        visual.bg,
      )}
    >
      <div className="text-[10px] font-medium tracking-[0.14em] text-slate-400 uppercase">
        System Posture
      </div>

      <div className="mt-2 flex items-center gap-3">
        <span className="relative flex h-3 w-3" aria-hidden="true">
          {breathDuration > 0 && (
            <span
              className={cn('absolute inset-0 rounded-full opacity-40', visual.dot)}
              style={{ animation: `cc-breathe ${breathDuration}ms ease-in-out infinite` }}
            />
          )}
          <span className={cn('relative h-3 w-3 rounded-full', visual.dot)} />
        </span>
        <span className={cn('font-mono text-2xl font-semibold tracking-tight', visual.text)}>
          {label}
        </span>
      </div>

      <div className="mt-2 flex items-end justify-between gap-3">
        <div className="min-w-0">
          {detail && <div className="text-xs text-slate-400 truncate">{detail}</div>}
          {sinceLabel && (
            <div className="mt-0.5 text-[10px] text-slate-500 font-mono">{sinceLabel}</div>
          )}
        </div>
        {typeof uptimePct === 'number' && (
          <div className="text-right shrink-0">
            <div className="font-mono text-sm text-slate-200">
              {uptimePct.toFixed(2)}
              <span className="text-slate-500">%</span>
            </div>
            <div className="text-[9px] text-slate-600 uppercase tracking-wider">24h</div>
          </div>
        )}
      </div>
    </div>
  );
}
