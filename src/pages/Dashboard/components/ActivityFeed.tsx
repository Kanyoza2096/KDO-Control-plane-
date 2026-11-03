import {
  AlertTriangle,
  CheckCircle2,
  Info,
  Radio,
  XCircle,
} from 'lucide-react';
import { useMemo, type ReactNode } from 'react';
import type { ActivityEvent } from '../../../store/useStore';
import { EmptyState } from './EmptyState';
import { cn } from '../../../lib/utils';

// ── Icon/tone map for each activity type ────────────────────────────────────
const TYPE_META: Record<
  ActivityEvent['type'],
  { icon: ReactNode; tone: string; label: string }
> = {
  info: {
    icon: <Info className="w-3.5 h-3.5" aria-hidden="true" />,
    tone: 'text-slate-400',
    label: 'Info',
  },
  success: {
    icon: <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />,
    tone: 'text-[color:var(--state-healthy-text)]',
    label: 'Success',
  },
  warning: {
    icon: <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />,
    tone: 'text-[color:var(--state-degraded-text)]',
    label: 'Warning',
  },
  error: {
    icon: <XCircle className="w-3.5 h-3.5" aria-hidden="true" />,
    tone: 'text-[color:var(--state-critical-text)]',
    label: 'Error',
  },
};

// ── Relative time formatting ───────────────────────────────────────────────
function relativeTime(iso: string): string {
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return '—';
  const sec = Math.max(0, Math.floor((Date.now() - t) / 1000));
  if (sec < 5) return 'now';
  if (sec < 60) return `${sec}s`;
  if (sec < 3600) return `${Math.floor(sec / 60)}m`;
  if (sec < 86400) return `${Math.floor(sec / 3600)}h`;
  return `${Math.floor(sec / 86400)}d`;
}

// ── Props ──────────────────────────────────────────────────────────────────
interface ActivityFeedProps {
  /** Events from the store's ring buffer, newest first. */
  events: ReadonlyArray<ActivityEvent>;
  /** Whether the backend feed is currently live. */
  live: boolean;
  /** Called when a specific event row is opened. */
  onOpenEvent?: (id: string) => void;
  /** Called when the "view all" affordance is clicked (e.g. → livelogs). */
  onViewAll?: () => void;
  /** Maximum rows to display before hitting the scroll cap. Defaults to 50. */
  maxRows?: number;
}

// ── Component ──────────────────────────────────────────────────────────────
export function ActivityFeed({
  events,
  live,
  onOpenEvent,
  onViewAll,
  maxRows = 50,
}: ActivityFeedProps) {
  // Cap the visible set and keep referential stability across re-renders.
  const visible = useMemo(() => events.slice(0, maxRows), [events, maxRows]);

  return (
    <div className="cc-panel flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Radio
            className={
              live
                ? 'w-3.5 h-3.5 text-[color:var(--state-live-text)]'
                : 'w-3.5 h-3.5 text-[color:var(--brand-text-muted)]'
            }
            aria-hidden="true"
          />
          <div>
            <div className="text-[10px] font-medium tracking-[0.14em] text-[color:var(--brand-text-muted)] uppercase">
              Activity
            </div>
            <div className="mt-0.5 text-sm text-[color:var(--brand-text-primary)] font-medium">
              Recent events
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[10px] font-mono text-[color:var(--brand-text-muted)]">
            {live ? `${events.length} buffered` : 'paused'}
          </span>
          {onViewAll && (
            <button
              type="button"
              onClick={onViewAll}
              className="cc-focus text-[10px] font-mono text-[color:var(--brand-text-secondary)] hover:text-[color:var(--brand-text-primary)] transition-colors rounded px-1 py-0.5 hover:bg-white/5"
              aria-label="View all activity"
            >
              view all →
            </button>
          )}
        </div>
      </div>

      {/* Body */}
      {visible.length === 0 ? (
        <EmptyState
          title="No activity yet"
          description="Events from workflows, deployments, and policy changes appear here as the backend emits them."
          className="flex-1"
        />
      ) : (
        <ul
          className="-mx-1 overflow-y-auto max-h-[440px] divide-y divide-[color:var(--surface-divider)]"
          aria-live="polite"
          aria-label="Recent activity feed"
          role="log"
        >
          {visible.map((event) => {
            const meta = TYPE_META[event.type];
            const timeLabel = relativeTime(event.timestamp);
            const correlationId =
              event.metadata?.correlationId ??
              event.metadata?.correlation_id ??
              null;

            return (
              <li
                key={event.id}
                className="group relative flex items-start gap-2.5 px-3 py-2 hover:bg-[color:var(--surface-subtle)] transition-colors"
              >
                {/* Icon */}
                <span
                  className={cn(
                    'mt-0.5 shrink-0 flex items-center justify-center w-6 h-6 rounded-md',
                    'bg-[color:var(--surface-subtle)] border border-[color:var(--brand-border)]',
                    meta.tone,
                  )}
                  title={meta.label}
                >
                  {meta.icon}
                </span>

                {/* Body */}
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline gap-2">
                    <span className="text-xs text-[color:var(--brand-text-primary)] truncate">
                      {event.message}
                    </span>
                    {event.source && (
                      <code className="font-mono text-[10px] text-[color:var(--brand-text-muted)] truncate shrink-0">
                        {event.source}
                      </code>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 mt-0.5 text-[10px] font-mono text-[color:var(--brand-text-muted)]">
                    <time
                      dateTime={event.timestamp}
                      title={new Date(event.timestamp).toLocaleString()}
                    >
                      {timeLabel}
                    </time>
                    {correlationId && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span
                          className="truncate"
                          title={String(correlationId)}
                        >
                          {String(correlationId).slice(0, 12)}
                        </span>
                      </>
                    )}
                  </div>
                </div>

                {/* Open affordance — visible on hover/focus only */}
                {onOpenEvent && (
                  <button
                    type="button"
                    onClick={() => onOpenEvent(event.id)}
                    className="cc-focus opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity text-[10px] text-[color:var(--brand-text-secondary)] hover:text-[color:var(--brand-text-primary)] px-1.5 py-0.5 rounded hover:bg-white/5 shrink-0"
                    aria-label={`Open event ${event.id}`}
                  >
                    open
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
