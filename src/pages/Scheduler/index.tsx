import { useEffect, useState } from 'react';
import { PageContainer } from '../../components/layout/PageContainer';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { OperationalActivityIndicator } from '../../components/ui/OperationalActivityIndicator';
import { CalendarClock, Plus, ShieldAlert, RefreshCw } from 'lucide-react';
import { useBackendQuery } from '../../hooks/useBackendQuery';
import { BrandSchedulerCard, type BrandSchedulerStatus } from '../../components/scheduler/BrandSchedulerCard';
import { SchedulerCalendar } from '../../components/scheduler/SchedulerCalendar';
import { ScheduleComposerPanel } from '../../components/scheduler/ScheduleComposerPanel';
import { api } from '../../lib/apiClient';
import type { SchedulerCalendarEvent } from '../../lib/schedulerCalendar';
import { confirmAction } from '../../store/useConfirmStore';
import { useStore } from '../../store/useStore';

export function SchedulerPage() {
  const query = useBackendQuery(['schedule', 'live'], () => api.getSchedule());
  const [triggeringBrandId, setTriggeringBrandId] = useState<string | null>(null);
  const [composerOpen, setComposerOpen] = useState(false);
  const [previewEvent, setPreviewEvent] = useState<SchedulerCalendarEvent | null>(null);
  const { showToast, workspaceId } = useStore();
  const data = query.data as any;
  // Accept only collection envelopes the scheduler explicitly understands.
  // A successful HTTP response with an unknown shape is unavailable evidence,
  // not proof that the workspace has zero scheduled brands.
  const scheduleCollection = Array.isArray(data) ? data
    : Array.isArray(data?.schedule) ? data.schedule
      : Array.isArray(data?.data?.schedule) ? data.data.schedule
        : Array.isArray(data?.data) ? data.data
          : null;
  const scheduleResponseFailed = data?.ok === false || typeof data?.error === 'string'
    || data?.data?.ok === false || typeof data?.data?.error === 'string';
  const scheduleShapeValid = Array.isArray(scheduleCollection)
    && scheduleCollection.every((item) => item && typeof item === 'object' && !Array.isArray(item)
      && typeof item.brand_id === 'string' && item.brand_id.trim().length > 0);
  const scheduleUnavailable = scheduleResponseFailed || !scheduleShapeValid;
  // Retain React Query's last successful data after a failed background refresh,
  // but explicitly mark it stale instead of presenting it as current.
  const hasUsableSnapshot = !scheduleUnavailable;
  const scheduleStale = query.isError && hasUsableSnapshot;
  const schedulerState = query.isLoading && !hasUsableSnapshot ? 'LOADING'
    : query.isError && !hasUsableSnapshot ? 'ERROR'
      : scheduleUnavailable ? 'UNAVAILABLE'
        : scheduleStale ? 'STALE'
          : 'OBSERVED';
  const schedulerStateTone = schedulerState === 'OBSERVED' || schedulerState === 'LOADING'
    ? 'text-cyan-300'
    : schedulerState === 'STALE' ? 'text-amber-300' : 'text-rose-300';
  const brands: BrandSchedulerStatus[] = hasUsableSnapshot ? scheduleCollection : [];
  const currentHourUtc = new Date().getUTCHours();
  const firedHoursToday: number[] = [];
  const totalPostsKnown = brands.every((b) => typeof b.posts_today === 'number');
  const totalDeadLettersKnown = brands.every((b) => typeof b.dead_letter_count === 'number');
  const totalPosts = totalPostsKnown ? brands.reduce((n, b) => n + (b.posts_today as number), 0) : null;
  const totalDeadLetters = totalDeadLettersKnown ? brands.reduce((n, b) => n + (b.dead_letter_count as number), 0) : null;
  const runningCount = brands.filter((b) => b.running === true).length;
  const unknownRunning = brands.filter((b) => typeof b.running !== 'boolean').length;

  useEffect(() => {
    setPreviewEvent(null);
  }, [workspaceId]);

  const handleTriggerPost = async (brand: BrandSchedulerStatus) => {
    if (!workspaceId) {
      showToast('Select a workspace before triggering a brand post.');
      return;
    }
    const approved = await confirmAction({
      title: `Trigger a post for ${brand.brand_name || brand.brand_id}`,
      body: 'This starts an immediate brand-specific publishing workflow. It may publish content to the brand’s connected social platforms after the backend pipeline and its safety checks complete. This is not a draft-only action.',
      confirmLabel: 'TRIGGER POST',
      danger: false,
      minRole: 'operator',
    });
    if (!approved) return;

    setTriggeringBrandId(brand.brand_id);
    try {
      const response: any = await api.triggerBrandPost(brand.brand_id);
      const result = response?.data ?? response;
      if (!result || result.ok !== true) {
        throw new Error(String(result?.error || result?.message || 'Backend did not acknowledge the post trigger'));
      }
      const jobId = result.job_id ? ` · Job ${result.job_id}` : '';
      showToast(result.queued === true
        ? `Post workflow queued for ${brand.brand_name || brand.brand_id}${jobId}`
        : `Post trigger accepted for ${brand.brand_name || brand.brand_id}${jobId}`);
      await query.refetch();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown trigger error';
      showToast(`Post trigger failed for ${brand.brand_name || brand.brand_id}: ${message}`);
    } finally {
      setTriggeringBrandId((current) => current === brand.brand_id ? null : current);
    }
  };

  return (
    <PageContainer>
      <div className="elite-scheduler-page">
        <div className="elite-page-heading">
          <div>
            <h1 className="flex items-center gap-2 font-mono text-xl font-bold text-slate-100"><CalendarClock className="h-5 w-5 text-cyan-400" /> SCHEDULER &amp; RECURRING WORK <OperationalActivityIndicator active={runningCount > 0 || triggeringBrandId !== null} available={!query.isLoading && !query.isError && !scheduleUnavailable} label="Scheduler operations" activeLabel="RUNNING" idleLabel="OBSERVED" /></h1>
            <p className="mt-1 text-xs text-slate-400">Observed brand schedules and worker state, with governed per-brand manual post triggers.</p>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[9px] text-slate-500">
              <span>SOURCE <span className="text-slate-400">GET /schedule</span></span>
              <span>WORKSPACE <span className="text-slate-400">{workspaceId || 'UNBOUND'}</span></span>
              <span>OBSERVED <span className="text-slate-400">{query.dataUpdatedAt ? new Date(query.dataUpdatedAt).toLocaleString() : 'NOT RECORDED'}</span></span>
              <span>STATE <span className={schedulerStateTone}>{schedulerState}</span></span>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="cyan">PER-BRAND TRIGGER AVAILABLE</Badge><Badge variant="warning">SCHEDULE CONFIGURATION UNAVAILABLE</Badge>
            <Button onClick={() => setComposerOpen((open) => !open)} variant="secondary" size="sm" icon={<CalendarClock className="h-3.5 w-3.5" />}>{composerOpen ? 'Hide preview' : 'Preview schedule'}</Button>
            <Button disabled variant="secondary" size="sm" icon={<Plus className="h-3.5 w-3.5" />}>Create schedule</Button>
            <Button onClick={() => void query.refetch()} disabled={query.isFetching} variant="outline" size="sm" icon={<RefreshCw className={`h-3.5 w-3.5 ${query.isFetching ? 'animate-spin' : ''}`} />}>Refresh</Button>
          </div>
        </div>

        <SchedulerCalendar
          brands={brands}
          scheduleState={schedulerState}
          scheduleObservedAt={query.dataUpdatedAt || null}
          scheduleError={query.error?.message || null}
          previewEvents={previewEvent ? [previewEvent] : []}
        />

        {composerOpen && (
          <ScheduleComposerPanel
            brands={brands}
            scheduleState={schedulerState}
            scheduleObservedAt={query.dataUpdatedAt || null}
            scheduleError={query.error?.message || null}
            onPreviewChange={setPreviewEvent}
            onClose={() => {
              setComposerOpen(false);
              setPreviewEvent(null);
            }}
          />
        )}

        {!hasUsableSnapshot && query.isError ? (
          <p role="alert" className="mt-3 rounded-lg border border-rose-400/20 bg-rose-400/[.04] px-3 py-2 text-[10px] leading-5 text-rose-200/85">
            Scheduler endpoint unreachable — {query.error?.message || 'no response was received'}. No schedule state is being inferred.
          </p>
        ) : scheduleUnavailable && !hasUsableSnapshot ? (
          <p role="alert" className="mt-3 rounded-lg border border-amber-400/20 bg-amber-400/[.04] px-3 py-2 text-[10px] leading-5 text-amber-200/85">
            Scheduler response shape unavailable — the endpoint responded without a recognised schedule collection. This is not an empty schedule.
          </p>
        ) : hasUsableSnapshot && brands.length === 0 ? (
          <p role="status" className="mt-3 rounded-lg border border-slate-700/60 bg-slate-950/40 px-3 py-2 text-[10px] leading-5 text-slate-500">
            The backend returned a valid, empty per-brand scheduler collection. No schedules are generated locally.
          </p>
        ) : null}

        {hasUsableSnapshot && brands.length > 0 ? <>
            {scheduleStale && <div role="alert" className="mt-4 rounded-xl border border-amber-400/25 bg-amber-400/[.05] p-3 text-xs text-amber-200">
              <div className="font-semibold">Showing last successful scheduler snapshot · not current</div>
              <p className="mt-1 text-amber-100/75">{query.error?.message || 'The latest refresh failed.'} Previously observed records remain visible until a refresh succeeds.</p>
              <p className="mt-1 text-[10px] text-amber-100/55">Last successful read: {query.dataUpdatedAt ? new Date(query.dataUpdatedAt).toLocaleString() : 'time unavailable'}</p>
            </div>}
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <SummaryTile label="Brands running" value={unknownRunning ? `${runningCount} confirmed · ${unknownRunning} unknown` : `${runningCount} / ${brands.length}`} accent={unknownRunning ? 'slate' : runningCount === brands.length ? 'cyan' : 'amber'} />
              <SummaryTile label="Posts today" value={totalPosts == null ? 'UNKNOWN' : String(totalPosts)} accent="cyan" />
              <SummaryTile label="Dead letters" value={totalDeadLetters == null ? 'UNKNOWN' : String(totalDeadLetters)} accent={totalDeadLetters == null ? 'slate' : totalDeadLetters > 0 ? 'amber' : 'slate'} />
              <SummaryTile label="Current hour (UTC)" value={`${String(currentHourUtc).padStart(2, '0')}:00`} accent="slate" />
            </div>
            <div className="mt-4 space-y-4">
              {brands.map((b) => <BrandSchedulerCard key={b.brand_id} sched={b} currentHourUtc={currentHourUtc} firedHoursToday={firedHoursToday} onTriggerPost={() => void handleTriggerPost(b)} triggering={triggeringBrandId === b.brand_id} />)}
            </div>
            <div className="mt-3 flex items-center justify-between text-[10px] text-slate-600">
              <span>{brands.length} brand{brands.length === 1 ? '' : 's'} · observed backend state · per-brand trigger controls</span>
              <span>Each brand timeline and next-fire estimate uses its declared timezone</span>
            </div>
          </> : null}

        <Card variant="glass" className="mt-6 p-4">
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
            <div>
              <h2 className="text-sm font-semibold text-slate-200">Scheduling command boundary</h2>
              <p className="mt-1 text-xs leading-5 text-slate-500">Per-brand manual post triggering is available through the authenticated backend workflow. Schedule creation, schedule editing, and pause/resume remain unavailable until KCPG exposes verified, workspace-scoped command contracts for those operations.</p>
            </div>
          </div>
        </Card>
      </div>
    </PageContainer>
  );
}

function SummaryTile({ label, value, accent }: { label: string; value: string; accent: 'cyan' | 'amber' | 'slate' }) {
  const color = {
    cyan: 'text-cyan-300 border-cyan-500/20 bg-cyan-500/[0.04]',
    amber: 'text-amber-300 border-amber-500/20 bg-amber-500/[0.04]',
    slate: 'text-slate-300 border-slate-800 bg-slate-950/40',
  }[accent];
  return <div className={`scheduler-summary-tile rounded-xl border p-3 ${color}`}><div className="text-[10px] uppercase tracking-wider text-slate-500">{label}</div><div className="mt-1 font-mono text-lg font-semibold">{value}</div></div>;
}

export default SchedulerPage;
