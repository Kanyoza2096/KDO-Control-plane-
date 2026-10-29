import { Activity, AlertTriangle, Clock, Cpu, Zap } from 'lucide-react';
import { Badge } from '../ui/Badge';
import { SchedulerTimeline } from './SchedulerTimeline';

export type BrandSchedulerStatus = {
  brand_id: string;
  brand_name: string;
  running: boolean;
  timezone: string;
  posts_today: number;
  max_posts_per_day: number;
  content_hours: number[];
  news_hours: number[];
  publish_busy: boolean;
  job_stats: {
    total?: number;
    published?: number;
    failed?: number;
    retrying?: number;
    active?: number;
  };
  circuit_breaker: string;
  dead_letter_count: number;
  success_rate_5m?: number;
  p95_latency_ms?: number;
  status?: string;
  current_step?: string;
  progress?: number;
  topic?: string;
  platforms?: string[];
};

function nextFireHour(
  contentHours: number[],
  newsHours: number[],
  currentHour: number,
): number | null {
  const all = [...contentHours, ...newsHours].sort((a, b) => a - b);
  for (const h of all) if (h > currentHour) return h;
  return all.length ? all[0] : null;
}

function formatNextFire(nextHour: number | null, currentHour: number): string {
  if (nextHour == null) return '—';
  const time = `${String(nextHour).padStart(2, '0')}:00`;
  const rollsToTomorrow = nextHour <= currentHour;
  return rollsToTomorrow ? `${time} tomorrow UTC` : `${time} UTC`;
}

/**
 * Live status dot — replaces Tailwind's slow animate-pulse with a
 * proper "live" pulse: a bright expanding ring around the dot, every
 * ~1.6s. Visually reads as "connected / receiving", not "fading in and
 * out". Uses the custom `scheduler-live-pulse` class defined in the
 * stylesheet.
 */
function LivePulseDot() {
  return (
    <span className="relative inline-flex h-1.5 w-1.5">
      <span className="scheduler-live-ring absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
      <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-400" />
    </span>
  );
}

export function BrandSchedulerCard({
  sched,
  currentHourUtc,
  firedHoursToday,
}: {
  sched: BrandSchedulerStatus;
  currentHourUtc: number;
  firedHoursToday: number[];
}) {
  const nextHour = nextFireHour(
    sched.content_hours ?? [],
    sched.news_hours ?? [],
    currentHourUtc,
  );
  const postsOver = sched.posts_today >= sched.max_posts_per_day;
  const circuit = (sched.circuit_breaker || 'UNKNOWN').toUpperCase();
  const healthy = sched.running && circuit === 'CLOSED' && !postsOver;

  return (
    <div
      className={`rounded-2xl border p-4 sm:p-5 transition-colors ${
        healthy
          ? 'border-slate-800 bg-slate-950/40'
          : 'border-amber-500/30 bg-amber-500/[0.03]'
      }`}
    >
      {/* ── Header row ──────────────────────────────────────────────── */}
      <div className="flex items-start justify-between gap-3">
        {/* Left: name + status pill. min-w-0 is critical here: without
            it, flexbox expands the child to fit content and break-words
            has no effect — the name wraps word-by-word on mobile. */}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h3 className="text-sm font-semibold text-slate-100 break-words">
              {sched.brand_name}
            </h3>
            {sched.running ? (
              <span className="flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-300 shrink-0">
                <LivePulseDot />
                Running
              </span>
            ) : (
              <span className="flex items-center gap-1.5 rounded-full bg-rose-500/10 px-2 py-0.5 text-[10px] font-medium text-rose-300 shrink-0">
                <span className="h-1.5 w-1.5 rounded-full bg-rose-400" />
                Stopped
              </span>
            )}
          </div>
          <div className="mt-0.5 font-mono text-[10px] text-slate-500 break-all">
            {sched.brand_id} · {sched.timezone}
          </div>
        </div>

        {/* Right: state badge(s). Stays top-right, wraps below if the
            left column is wide. */}
        <div className="flex flex-col items-end gap-1 shrink-0">
          {postsOver ? (
            <Badge variant="warning">Daily cap reached</Badge>
          ) : sched.publish_busy ? (
            <Badge variant="default">Publishing</Badge>
          ) : (
            <Badge variant="success">Idle</Badge>
          )}
          {circuit !== 'CLOSED' && (
            <Badge variant="warning">
              <AlertTriangle className="mr-1 h-3 w-3" /> Circuit {circuit}
            </Badge>
          )}
        </div>
      </div>

      {/* ── 4-metric strip ──────────────────────────────────────────── */}
      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Metric
          icon={<Activity className="h-3.5 w-3.5 text-cyan-400" />}
          label="Posts today"
          value={`${sched.posts_today} / ${sched.max_posts_per_day}`}
          warn={postsOver}
        />
        <Metric
          icon={<Clock className="h-3.5 w-3.5 text-violet-400" />}
          label="Next fire"
          value={formatNextFire(nextHour, currentHourUtc)}
        />
        <Metric
          icon={<Cpu className="h-3.5 w-3.5 text-slate-400" />}
          label="Active jobs"
          value={String(sched.job_stats?.active ?? 0)}
        />
        <Metric
          icon={<AlertTriangle className="h-3.5 w-3.5 text-rose-400" />}
          label="Dead letters"
          value={String(sched.dead_letter_count ?? 0)}
          warn={(sched.dead_letter_count ?? 0) > 0}
        />
      </div>

      {/* ── Day timeline ────────────────────────────────────────────── */}
      <SchedulerTimeline
        contentHours={sched.content_hours ?? []}
        newsHours={sched.news_hours ?? []}
        currentHourUtc={currentHourUtc}
        firedHours={firedHoursToday}
      />

      {/* ── Footer: secondary stats ─────────────────────────────────── */}
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-slate-800/60 pt-3 text-[10px] text-slate-500">
        <span>
          <span className="text-slate-600">Published:</span>{' '}
          {sched.job_stats?.published ?? 0}
        </span>
        <span>
          <span className="text-slate-600">Failed:</span> {sched.job_stats?.failed ?? 0}
        </span>
        <span>
          <span className="text-slate-600">Retrying:</span>{' '}
          {sched.job_stats?.retrying ?? 0}
        </span>
        {sched.success_rate_5m != null && (
          <span>
            <span className="text-slate-600">5m success:</span>{' '}
            {(sched.success_rate_5m * 100).toFixed(1)}%
          </span>
        )}
        {sched.topic && (
          <span className="flex min-w-0 items-center gap-1">
            <Zap className="h-3 w-3 shrink-0" />
            <span className="truncate">Current: {sched.topic}</span>
          </span>
        )}
      </div>
    </div>
  );
}

function Metric({
  icon,
  label,
  value,
  warn = false,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  warn?: boolean;
}) {
  return (
    <div
      className={`rounded-lg border p-2 ${
        warn
          ? 'border-amber-500/30 bg-amber-500/[0.05]'
          : 'border-slate-800/60 bg-slate-950/40'
      }`}
    >
      <div className="flex items-center gap-1.5 text-[10px] text-slate-500">
        {icon}
        <span>{label}</span>
      </div>
      <div
        className={`mt-0.5 font-mono text-sm font-medium ${
          warn ? 'text-amber-300' : 'text-slate-200'
        }`}
      >
        {value}
      </div>
    </div>
  );
}
