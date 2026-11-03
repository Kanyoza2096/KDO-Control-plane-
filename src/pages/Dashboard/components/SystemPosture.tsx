import { MOTION } from '../../../lib/motion';
import { cn } from '../../../lib/utils';

export type PostureTone = 'healthy' | 'degraded' | 'critical' | 'unknown' | 'live';

interface SystemPostureProps {
  tone: PostureTone;
  label: string;
  detail?: string;
  uptimePct?: number | null;
  sinceLabel?: string;
}

const TONE_TEXT: Record<PostureTone, string> = {
  healthy:  'text-[color:var(--state-healthy-text)]',
  degraded: 'text-[color:var(--state-degraded-text)]',
  critical: 'text-[color:var(--state-critical-text)]',
  unknown:  'text-[color:var(--state-unknown-text)]',
  live:     'text-[color:var(--state-live-text)]',
};

const TONE_DOT: Record<PostureTone, string> = {
  healthy:  'bg-[color:var(--state-healthy-dot)]',
  degraded: 'bg-[color:var(--state-degraded-dot)]',
  critical: 'bg-[color:var(--state-critical-dot)]',
  unknown:  'bg-[color:var(--state-unknown-dot)]',
  live:     'bg-[color:var(--state-live-dot)]',
};

export function SystemPosture({
  tone,
  label,
  detail,
  uptimePct,
  sinceLabel,
}: SystemPostureProps) {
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
      data-tone={tone}
      className="cc-posture col-span-2 lg:col-span-1"
    >
      <div className="text-[10px] font-medium tracking-[0.14em] text-[color:var(--brand-text-muted)] uppercase">
        System Posture
      </div>

      <div className="mt-2 flex items-center gap-3">
        <span className="relative flex h-3 w-3" aria-hidden="true">
          {breathDuration > 0 && (
            <span
              className={cn('absolute inset-0 rounded-full opacity-40', TONE_DOT[tone])}
              style={{ animation: `cc-breathe ${breathDuration}ms ease-in-out infinite` }}
            />
          )}
          <span className={cn('relative h-3 w-3 rounded-full', TONE_DOT[tone])} />
        </span>
        <span className={cn('font-mono text-2xl font-semibold tracking-tight', TONE_TEXT[tone])}>
          {label}
        </span>
      </div>

      <div className="mt-2 flex items-end justify-between gap-3">
        <div className="min-w-0">
          {detail && (
            <div className="text-xs text-[color:var(--brand-text-secondary)] truncate">
              {detail}
            </div>
          )}
          {sinceLabel && (
            <div className="mt-0.5 text-[10px] text-[color:var(--brand-text-muted)] font-mono">
              {sinceLabel}
            </div>
          )}
        </div>
        {typeof uptimePct === 'number' && (
          <div className="text-right shrink-0">
            <div className="font-mono text-sm text-[color:var(--brand-text-primary)]">
              {uptimePct.toFixed(2)}
              <span className="text-[color:var(--brand-text-muted)]">%</span>
            </div>
            <div className="text-[9px] text-[color:var(--brand-text-muted)] uppercase tracking-wider">
              24h
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
