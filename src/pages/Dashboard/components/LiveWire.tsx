import {
  AlertTriangle,
  CheckCircle2,
  Info,
  Radio,
  XCircle,
} from 'lucide-react';
import type { ReactNode } from 'react';
import type { ActivityEvent } from '../../../store/useStore';
import { EmptyState } from './EmptyState';
import { cn } from '../../../lib/utils';

const TYPE_META: Record<
  ActivityEvent['type'],
  { icon: ReactNode; tone: string }
> = {
  info: { icon: <Info className="w-3.5 h-3.5" />, tone: 'text-slate-400' },
  success: { icon: <CheckCircle2 className="w-3.5 h-3.5" />, tone: 'text-emerald-300' },
  warning: { icon: <AlertTriangle className="w-3.5 h-3.5" />, tone: 'text-amber-300' },
  error: { icon: <XCircle className="w-3.5 h-3.5" />, tone: 'text-rose-300' },
};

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

interface ActivityFeedProps {
  events: ReadonlyArray<ActivityEvent>;
  live: boolean;
  onOpenEvent?: (id: string) => void;
}

export function ActivityFeed({ events, live, onOpenEvent }: ActivityFeedProps) {
  return (
    <div className="cc-panel flex flex-col h-full">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Radio
            className={live ? 'w-3.5 h-3.5 text-cyan-300' : 'w-3.5 h-3.5 text-slate-500'}
            aria-hidden="true"
          />
          <div>
            <div className="text-[10px] font-medium tracking-[0.14em] text-slate-500 uppercase">
              Activity
            </div>
            <div className="mt-0.5 text-sm text-slate-200 font-medium">
              Recent events
            </div>
          </div>
        </div>
        <span className="text-[10px] font-mono text-slate-500">
          {live ? `${events.length} buffered` : 'paused'}
        </span>
      </div>

      {events.length === 0 ? (
        <EmptyState
          title="No activity yet"
          description="Events from workflows, deployments, and policy changes appear here as the backend emits them."
          className="flex-1"
        />
      ) : (
        <ul
          className="-mx-1 overflow-y-auto max-h-[440px] divide-y divide-white/[0.04]"
          aria-live="polite"
          aria-label="Recent activity feed"
        >
          {events.map((event) => {
            const meta = TYPE_META[event.type];
            return (
              <li
                key={event.id}
                className="group relative flex items-start gap-2.5 px-3 py-2 hover:bg-white/[0.025] transition-colors"
              >
                <span
                  className={cn(
                    'mt-0.5 shrink-0 flex items-center justify-center w-6 h-6 rounded-md',
                    'bg-white/[0.03] border border-white/[0.06]',
                    meta.tone,
                  )}
                  aria-hidden="true"
                >
                  {meta.icon}
                </span>

                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline gap-2">
                    <span className="text-xs text-slate-200 truncate">
                      {event.message}
                    </span>
                    {event.source && (
                      <code className="font-mono text-[10px] text-slate-500 truncate">
                        {event.source}
                      </code>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 mt-0.5 text-[10px] font-mono text-slate-500">
                    <span>{relativeTime(event.timestamp)}</span>
                    {event.metadata?.correlationId && (
                      <>
                        <span>·</span>
                        <span className="truncate">
                          {String(event.metadata.correlationId)}
                        </span>
                      </>
                    )}
                  </div>
                </div>

                {onOpenEvent && (
                  <button
                    type="button"
                    onClick={() => onOpenEvent(event.id)}
                    className="opacity-0 group-hover:opacity-100 transition-opacity text-[10px] text-slate-400 hover:text-slate-100 px-1.5 py-0.5 rounded hover:bg-white/5"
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
