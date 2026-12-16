import { Activity, AlertTriangle, Clock, Cpu, Zap, Send, Loader2 } from 'lucide-react';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { SchedulerTimeline } from './SchedulerTimeline';
import { describeFieldValue } from '../../lib/activityLanguage';

export type BrandSchedulerStatus = {
  brand_id: string;
  brand_name: string;
  running: boolean | null;
  timezone: string;
  posts_today: number | null;
  max_posts_per_day: number | null;
  content_hours: number[];
  news_hours: number[];
  publish_busy: boolean | null;
  job_stats: { total?: number | null; published?: number | null; failed?: number | null; retrying?: number | null; active?: number | null; };
  circuit_breaker: string | null;
  dead_letter_count: number | null;
  success_rate_5m?: number | null;
  p95_latency_ms?: number | null;
  status?: string;
  current_step?: string;
  progress?: number | null;
  topic?: string;
  platforms?: string[];
};

function nextFireHour(contentHours: number[], newsHours: number[], currentHour: number): number | null {
  const all = [...contentHours, ...newsHours].sort((a, b) => a - b);
  for (const h of all) if (h > currentHour) return h;
  return all.length ? all[0] : null;
}

function formatNextFire(nextHour: number | null, currentHour: number, timezone: string): string {
  if (nextHour == null) return '—';
  const time = `${String(nextHour).padStart(2, '0')}:00`;
  return nextHour <= currentHour ? `${time} tomorrow\n${timezone}` : `${time}\n${timezone}`;
}

function LivePulseDot() {
  return <span className="relative inline-flex h-1.5 w-1.5"><span className="scheduler-live-ring absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75" /><span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-cyan-400" /></span>;
}

export function BrandSchedulerCard({ sched, currentHourUtc, firedHoursToday, onTriggerPost, triggering = false }: { sched: BrandSchedulerStatus; currentHourUtc: number; firedHoursToday: number[]; onTriggerPost: () => void; triggering?: boolean }) {
  let scheduleHour: number | null = null;
  try {
    if (sched.timezone) scheduleHour = Number(new Intl.DateTimeFormat('en-US', { timeZone: sched.timezone, hour: '2-digit', hourCycle: 'h23' }).format(new Date()));
  } catch { scheduleHour = null; }
  const nextHour = scheduleHour == null ? null : nextFireHour(sched.content_hours ?? [], sched.news_hours ?? [], scheduleHour);
  const postsOver = sched.posts_today != null && sched.max_posts_per_day != null && sched.posts_today >= sched.max_posts_per_day;
  const circuit = (sched.circuit_breaker || 'UNKNOWN').toUpperCase();
  const nominal = sched.running === true && circuit === 'CLOSED' && sched.posts_today != null && sched.max_posts_per_day != null && !postsOver;
  const triggerDisabledReason = circuit !== 'CLOSED' ? `Post trigger blocked: circuit breaker is ${circuit}.` : postsOver ? 'Post trigger blocked: daily publishing cap reached.' : sched.publish_busy === true ? 'A publish is already in progress for this brand.' : null;

  return (
    <div className={`scheduler-brand-card rounded-2xl border p-4 sm:p-5 transition-colors ${nominal ? 'border-slate-800 bg-slate-950/40' : 'border-amber-500/30 bg-amber-500/[0.03]'}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h3 className="text-sm font-semibold text-slate-100 break-words">{sched.brand_name || 'Unnamed brand'}</h3>
            {sched.running === true ? <span title="Backend-reported running state. Activity is not a health guarantee." className="flex items-center gap-1.5 rounded-full bg-cyan-500/10 px-2 py-0.5 text-[10px] font-medium text-cyan-300 shrink-0"><LivePulseDot /> Running</span>
              : sched.running === false ? <span className="flex items-center gap-1.5 rounded-full bg-rose-500/10 px-2 py-0.5 text-[10px] font-medium text-rose-300 shrink-0"><span className="h-1.5 w-1.5 rounded-full bg-rose-400" /> Stopped</span>
              : <Badge variant="secondary">State unknown</Badge>}
          </div>
          <div className="mt-0.5 font-mono text-[10px] text-slate-500 break-words">{sched.timezone || 'Timezone unknown'} <details className="mt-1 inline-block"><summary className="cursor-pointer text-[9px] text-slate-600">Technical reference</summary><code className="block break-all text-[9px]">{sched.brand_id}</code></details></div>
        </div>
        <div className="flex flex-col items-end gap-1 shrink-0">
          {postsOver ? <Badge variant="warning">Daily cap reached</Badge> : sched.publish_busy === true ? <Badge variant="cyan">Publishing</Badge> : sched.publish_busy === false ? <Badge variant="secondary">Idle</Badge> : <Badge variant="secondary">Queue state unknown</Badge>}
          {circuit !== 'CLOSED' && <Badge variant={circuit === 'UNKNOWN' ? 'secondary' : 'warning'}><AlertTriangle className="mr-1 h-3 w-3" /> Publishing protection: {describeFieldValue('status', circuit.toLowerCase())}</Badge>}
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Metric icon={<Activity className="h-3.5 w-3.5 text-cyan-400" />} label="Posts today" value={`${sched.posts_today ?? '—'} / ${sched.max_posts_per_day ?? '—'}`} warn={postsOver} />
        <Metric icon={<Clock className="h-3.5 w-3.5 text-cyan-400" />} label="Next fire" value={scheduleHour == null ? "Timezone unknown" : formatNextFire(nextHour, scheduleHour, sched.timezone)} />
        <Metric icon={<Cpu className="h-3.5 w-3.5 text-slate-400" />} label="Active jobs" value={String(sched.job_stats?.active ?? '—')} />
        <Metric icon={<AlertTriangle className="h-3.5 w-3.5 text-rose-400" />} label="Dead letters" value={String(sched.dead_letter_count ?? '—')} warn={(sched.dead_letter_count ?? 0) > 0} />
      </div>

      <SchedulerTimeline contentHours={sched.content_hours ?? []} newsHours={sched.news_hours ?? []} currentHourUtc={scheduleHour ?? -1} timezone={sched.timezone || 'Timezone unknown'} firedHours={firedHoursToday} />

      {(sched.publish_busy === true || (typeof sched.progress === 'number' && Number.isFinite(sched.progress)) || Boolean(sched.current_step)) && (
        <div className="mt-3 rounded-xl border border-cyan-500/15 bg-cyan-500/[0.035] p-3" aria-live="polite">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-[10px] font-semibold uppercase tracking-[.14em] text-cyan-200/80">Reported workflow activity</div>
            <Badge variant={sched.publish_busy === true ? 'cyan' : 'secondary'}>{sched.status ? describeFieldValue('status', sched.status) : (sched.publish_busy === true ? 'Publishing in progress' : 'Latest reported state')}</Badge>
          </div>
          {sched.current_step && <div className="mt-1 text-xs text-slate-300">{sched.current_step}</div>}
          {typeof sched.progress === 'number' && Number.isFinite(sched.progress) && (
            <div className="mt-2">
              <div className="mb-1 flex justify-between text-[10px] text-slate-500"><span>Backend-reported progress</span><span className="font-mono tabular-nums">{Math.round(Math.min(100, Math.max(0, sched.progress <= 1 ? sched.progress * 100 : sched.progress)))}%</span></div>
              <div className="h-1.5 overflow-hidden rounded-full bg-slate-800"><div className="h-full rounded-full bg-cyan-400 transition-[width]" style={{ width: `${Math.min(100, Math.max(0, sched.progress <= 1 ? sched.progress * 100 : sched.progress))}%` }} /></div>
            </div>
          )}
          {sched.topic && <div className="mt-2 truncate text-[10px] text-slate-500">Topic: {sched.topic}</div>}
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/60 pt-3">
        <div className="min-w-0 text-[10px] text-slate-500">{triggerDisabledReason || 'Starts an immediate, brand-specific publishing workflow.'}</div>
        <Button size="sm" variant="outline" className="min-h-10 w-full sm:w-auto" disabled={triggering || Boolean(triggerDisabledReason)} onClick={onTriggerPost} icon={triggering ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}>
          {triggering ? 'Queueing…' : 'Trigger post'}
        </Button>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-slate-800/60 pt-3 text-[10px] text-slate-500">
        <span><span className="text-slate-600">Published:</span> {sched.job_stats?.published ?? '—'}</span>
        <span><span className="text-slate-600">Failed:</span> {sched.job_stats?.failed ?? '—'}</span>
        <span><span className="text-slate-600">Retrying:</span> {sched.job_stats?.retrying ?? '—'}</span>
        {sched.success_rate_5m != null && <span><span className="text-slate-600">5m success:</span> {(sched.success_rate_5m * 100).toFixed(1)}%</span>}
        {sched.status && <span><span className="text-slate-600">Reported state:</span> {describeFieldValue('status', sched.status)}</span>}
        {sched.topic && <span className="flex min-w-0 items-center gap-1"><Zap className="h-3 w-3 shrink-0" /><span className="truncate">Current: {sched.topic}</span></span>}
      </div>
    </div>
  );
}

function Metric({ icon, label, value, warn = false }: { icon: React.ReactNode; label: string; value: string; warn?: boolean }) {
  return <div className={`rounded-lg border p-2 ${warn ? 'border-amber-500/30 bg-amber-500/[0.05]' : 'border-slate-800/60 bg-slate-950/40'}`}>
    <div className="flex items-center gap-1.5 text-[10px] text-slate-500">{icon}<span>{label}</span></div>
    <div className={`mt-0.5 whitespace-pre-line font-mono text-sm font-medium leading-tight ${warn ? 'text-amber-300' : 'text-slate-200'}`}>{value}</div>
  </div>;
}
