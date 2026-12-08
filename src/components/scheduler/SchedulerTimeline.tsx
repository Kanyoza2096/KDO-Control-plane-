import { useMemo } from 'react';
import { clsx } from 'clsx';

/**
 * A 24-hour horizontal strip showing content_hours and news_hours for
 * a single brand. Past hours dim, current hour highlights, future hours
 * are normal. Nothing fires here — this is purely a temporal projection
 * of the brand's declared schedule.
 */
export function SchedulerTimeline({
  contentHours,
  newsHours,
  currentHourUtc,
  timezone,
  firedHours,
}: {
  contentHours: number[];
  newsHours: number[];
  currentHourUtc: number;
  timezone?: string;
  firedHours?: number[];
}) {
  const fired = useMemo(() => new Set(firedHours ?? []), [firedHours]);
  const zoneLabel = timezone || 'UTC';
  const content = useMemo(() => new Set(contentHours), [contentHours]);
  const news = useMemo(() => new Set(newsHours), [newsHours]);

  return (
    <div className="mt-3">
      <div className="mb-1 flex items-center justify-between text-[10px] uppercase tracking-wider text-slate-600">
        <span>00:00 {zoneLabel}</span>
        <span>12:00</span>
        <span>23:00</span>
      </div>
      <div
        className="grid grid-cols-24 gap-[2px]"
        role="img"
        aria-label={`24-hour declared schedule for ${zoneLabel}: ${contentHours.length} content slots and ${newsHours.length} news slots. This is a temporal projection, not a health or execution claim.`}
      >
        {Array.from({ length: 24 }, (_, h) => {
          const isContent = content.has(h);
          const isNews = news.has(h);
          const isFired = fired.has(h);
          const isCurrent = h === currentHourUtc;
          const isPast = h < currentHourUtc;

          return (
            <div
              key={h}
              className={clsx(
                'relative h-6 rounded-sm transition-colors',
                // Fire-type base color
                isContent && !isPast && 'bg-cyan-500/70',
                isContent && isPast && 'bg-cyan-500/25',
                isNews && !isPast && 'bg-teal-500/70',
                isNews && isPast && 'bg-teal-500/25',
                !isContent && !isNews && 'bg-slate-800/50',
                // Current hour ring
                isCurrent && 'ring-1 ring-cyan-400/80',
                // Fired marker: evidence that the slot fired, not a health claim.
                isFired && 'outline outline-1 outline-slate-300',
              )}
              title={
                isContent
                  ? `Content slot ${String(h).padStart(2, '0')}:00 ${zoneLabel}${isFired ? ' (fired)' : ''}`
                  : isNews
                  ? `News slot ${String(h).padStart(2, '0')}:00 ${zoneLabel}${isFired ? ' (fired)' : ''}`
                  : `No slot at ${String(h).padStart(2, '0')}:00 ${zoneLabel}`
              }
            />
          );
        })}
      </div>
      <div className="mt-1.5 flex items-center gap-3 text-[10px] text-slate-500">
        <span className="flex items-center gap-1">
          <span className="inline-block h-2 w-2 rounded-sm bg-cyan-500/70" />
          Content
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block h-2 w-2 rounded-sm bg-teal-500/70" />
          News
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block h-2 w-2 rounded-sm bg-slate-800/50" />
          No slot
        </span>
        <span className="ml-auto flex items-center gap-1">
          <span className="inline-block h-2 w-2 rounded-sm ring-1 ring-cyan-400/80" />
          Current
        </span>
        {fired.size > 0 && <span className="flex items-center gap-1">
          <span className="inline-block h-2 w-2 rounded-sm outline outline-1 outline-slate-300" />
          Fired
        </span>}
      </div>
    </div>
  );
}
