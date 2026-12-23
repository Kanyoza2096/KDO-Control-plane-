import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  CalendarDays,
  CalendarRange,
  ChevronLeft,
  ChevronRight,
  Download,
  Info,
  List,
  ShieldAlert,
  Sparkles,
  X,
} from 'lucide-react';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { cn } from '../../lib/utils';
import type { BrandSchedulerStatus } from './BrandSchedulerCard';
import type { PostItem } from '../../pages/Posts/types';
import {
  advisoryForDate,
  buildCadenceEvents,
  buildICS,
  buildMonthGrid,
  buildPostEvents,
  buildWeekDates,
  capacityForDay,
  eventStatusLabel,
  eventTone,
  formatDateKeyLabel,
  formatLongDateKey,
  getWeekdayLabels,
  hasOptimalAdvisory,
  indexEventsByDate,
  isValidTimeZone,
  shiftDateKey,
  shiftMonthKey,
  startOfMonthKey,
  todayKeyInTimeZone,
  warningLabel,
  type AdvisoryWindow,
  type CalendarLayerFilter,
  type CalendarLayerState,
  type CalendarPostStatusFilter,
  type CalendarView,
  type DayCapacity,
  type SchedulerCalendarEvent,
  type UnparsedPostTimestamp,
} from '../../lib/schedulerCalendar';

export interface SchedulerCalendarViewProps {
  brands: BrandSchedulerStatus[];
  scheduleState: CalendarLayerState;
  scheduleObservedAt: number | null;
  scheduleError?: string | null;
  posts: PostItem[] | null;
  postsState: CalendarLayerState;
  postsObservedAt: number | null;
  postsError?: string | null;
  optimalWindows: AdvisoryWindow[];
  optimalState: CalendarLayerState;
  optimalObservedAt: number | null;
  optimalError?: string | null;
  workspaceId: string | null;
  previewEvents?: SchedulerCalendarEvent[];
  initialView?: CalendarView;
  initialDateKey?: string;
  initialTimeZone?: string;
  onExported?: (message: string) => void;
}

const VIEWS: Array<{ id: CalendarView; label: string; icon: typeof CalendarDays }> = [
  { id: 'month', label: 'Month', icon: CalendarDays },
  { id: 'week', label: 'Week', icon: CalendarRange },
  { id: 'agenda', label: 'Agenda', icon: List },
];

function browserTimeZone(): string {
  try {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return zone && isValidTimeZone(zone) ? zone : 'UTC';
  } catch {
    return 'UTC';
  }
}

function formatObserved(timestamp: number | null): string {
  return timestamp ? new Date(timestamp).toLocaleString() : 'NOT RECORDED';
}

function layerBadgeVariant(state: CalendarLayerState): 'cyan' | 'outline' | 'warning' | 'error' | 'secondary' {
  if (state === 'OBSERVED' || state === 'LOADING') return 'cyan';
  if (state === 'STALE') return 'warning';
  if (state === 'EMPTY') return 'outline';
  if (state === 'UNBOUND') return 'secondary';
  return 'error';
}

function LayerStateBadge({ label, state }: { label: string; state: CalendarLayerState }) {
  return <Badge variant={layerBadgeVariant(state)} size="sm">{label} {state}</Badge>;
}

function emptyMessageFor(state: CalendarLayerState, emptyMessage: string): string {
  if (state === 'LOADING') return 'Loading…';
  if (state === 'UNAVAILABLE' || state === 'ERROR' || state === 'UNBOUND') return 'Unavailable.';
  if (state === 'STALE') return `${emptyMessage} Last successful snapshot shown; may be stale.`;
  return emptyMessage;
}


function TodayMarker({ compact = false }: { compact?: boolean }) {
  return (
    <span
      className={cn('kdo-calendar-today', compact && 'is-compact')}
      title="Today · current day marker"
      aria-hidden="true"
    >
      <span className="kdo-calendar-today-pulse" />
      {!compact && 'TODAY'}
    </span>
  );
}

export function SchedulerCalendarView({
  brands,
  scheduleState,
  scheduleObservedAt,
  scheduleError,
  posts,
  postsState,
  postsObservedAt,
  postsError,
  optimalWindows,
  optimalState,
  optimalObservedAt,
  optimalError,
  workspaceId,
  previewEvents = [],
  initialView = 'month',
  initialDateKey,
  initialTimeZone,
  onExported,
}: SchedulerCalendarViewProps) {
  const browserZone = useMemo(() => browserTimeZone(), []);
  const [view, setView] = useState<CalendarView>(initialView);
  const [displayTimeZone, setDisplayTimeZone] = useState(() => (
    initialTimeZone && isValidTimeZone(initialTimeZone) ? initialTimeZone : browserZone
  ));
  const [anchorDate, setAnchorDate] = useState(() => {
    const base = initialDateKey && /^\d{4}-\d{2}-\d{2}$/.test(initialDateKey)
      ? initialDateKey
      : todayKeyInTimeZone(initialTimeZone && isValidTimeZone(initialTimeZone) ? initialTimeZone : browserZone);
    return initialView === 'month' ? startOfMonthKey(base) : base;
  });
  const todayKey = todayKeyInTimeZone(displayTimeZone);
  const [focusDate, setFocusDate] = useState(todayKey);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [brandFilter, setBrandFilter] = useState('all');
  const [layerFilter, setLayerFilter] = useState<CalendarLayerFilter>('all');
  const [statusFilter, setStatusFilter] = useState<CalendarPostStatusFilter>('all');

  useEffect(() => {
    setSelectedDate(null);
  }, [workspaceId]);

  useEffect(() => {
    setFocusDate(todayKey);
  }, [todayKey]);

  const closeDay = useCallback(() => setSelectedDate(null), []);

  const timezoneOptions = useMemo(() => {
    const zones = new Set<string>(['UTC', browserZone, displayTimeZone]);
    for (const brand of brands) {
      if (brand.timezone && isValidTimeZone(brand.timezone)) zones.add(brand.timezone);
    }
    for (const zone of [
      'Europe/London',
      'Europe/Paris',
      'America/New_York',
      'America/Los_Angeles',
      'Asia/Dubai',
      'Asia/Singapore',
      'Asia/Tokyo',
      'Australia/Sydney',
    ]) {
      if (isValidTimeZone(zone)) zones.add(zone);
    }
    return [...zones].sort((a, b) => a.localeCompare(b));
  }, [brands, browserZone, displayTimeZone]);

  const monthGrid = useMemo(() => {
    if (view !== 'month') return null;
    return buildMonthGrid(Number(anchorDate.slice(0, 4)), Number(anchorDate.slice(5, 7)));
  }, [view, anchorDate]);

  const visibleDates = useMemo(() => {
    if (view === 'month' && monthGrid) return monthGrid.dates;
    if (view === 'week') return buildWeekDates(anchorDate);
    return Array.from({ length: 14 }, (_, index) => shiftDateKey(anchorDate, index));
  }, [view, anchorDate, monthGrid]);

  const periodLabel = view === 'month' && monthGrid
    ? monthGrid.monthLabel
    : `${formatDateKeyLabel(visibleDates[0])} – ${formatDateKeyLabel(visibleDates[visibleDates.length - 1])}`;

  useEffect(() => {
    if (visibleDates.includes(focusDate)) return;
    const firstInMonth = visibleDates.find((dateKey) => dateKey.slice(0, 7) === anchorDate.slice(0, 7));
    setFocusDate(firstInMonth || visibleDates[0]);
  }, [visibleDates, focusDate, anchorDate]);

  const cadenceEvents = useMemo(
    () => buildCadenceEvents(brands, visibleDates, displayTimeZone),
    [brands, visibleDates, displayTimeZone],
  );
  const postProjection = useMemo(
    () => buildPostEvents(posts ?? [], displayTimeZone),
    [posts, displayTimeZone],
  );
  const allEvents = useMemo(
    () => [...cadenceEvents, ...postProjection.events, ...previewEvents],
    [cadenceEvents, postProjection.events, previewEvents],
  );

  const filteredEvents = useMemo(() => allEvents.filter((event) => {
    if (event.kind === 'preview') return true;
    if (layerFilter === 'cadence' && event.kind !== 'cadence') return false;
    if (layerFilter === 'posts' && event.kind !== 'post') return false;
    if (event.kind === 'cadence' && brandFilter !== 'all' && event.brandId !== brandFilter) return false;
    if (event.kind === 'post' && statusFilter !== 'all') {
      if (statusFilter === 'scheduled' && !['SCHEDULED', 'QUEUED'].includes(event.status)) return false;
      if (statusFilter === 'pending' && event.status !== 'PENDING') return false;
      if (statusFilter === 'published' && event.status !== 'PUBLISHED') return false;
      if (statusFilter === 'failed' && event.status !== 'FAILED') return false;
      if (statusFilter === 'draft' && event.status !== 'DRAFT') return false;
    }
    return true;
  }), [allEvents, layerFilter, brandFilter, statusFilter]);

  const eventsByDate = useMemo(() => indexEventsByDate(filteredEvents), [filteredEvents]);
  const advisoryByDate = useMemo(() => {
    const index = new Map<string, AdvisoryWindow[]>();
    for (const dateKey of visibleDates) {
      const windows = advisoryForDate(dateKey, optimalWindows);
      if (hasOptimalAdvisory(windows)) index.set(dateKey, windows);
    }
    return index;
  }, [visibleDates, optimalWindows]);

  const recurringConflicts = useMemo(() => {
    const seen = new Set<string>();
    const conflicts: Array<{ key: string; brand: string; time: string }> = [];
    for (const event of cadenceEvents) {
      if (!event.warnings.includes('DUPLICATE_CONTENT_AND_NEWS_SLOT')) continue;
      const key = `${event.brandName || event.brandId}:${event.brandLocalTime}`;
      if (seen.has(key)) continue;
      seen.add(key);
      conflicts.push({
        key,
        brand: event.brandName || event.brandId || 'brand',
        time: event.brandLocalTime || 'time unknown',
      });
    }
    return conflicts;
  }, [cadenceEvents]);

  const exportableEvents = useMemo(
    () => filteredEvents.filter((event) => event.kind !== 'preview' && event.instant && visibleDates.includes(event.dateKey)),
    [filteredEvents, visibleDates],
  );
  const unexportableCount = filteredEvents.filter(
    (event) => event.kind !== 'preview' && !event.instant && visibleDates.includes(event.dateKey),
  ).length;
  const visibleEventCount = visibleDates.reduce(
    (total, dateKey) => total + (eventsByDate.get(dateKey)?.length ?? 0),
    0,
  );

  const anyLayerLoading = scheduleState === 'LOADING' || postsState === 'LOADING';
  const anyLayerUnavailable = ['UNAVAILABLE', 'ERROR', 'UNBOUND'].includes(scheduleState)
    || ['UNAVAILABLE', 'ERROR', 'UNBOUND'].includes(postsState);
  const emptyLabel = anyLayerLoading ? 'Loading…' : anyLayerUnavailable ? 'Partial data' : 'No events';

  const dayAriaLabel = (dateKey: string, dayEvents: SchedulerCalendarEvent[], advisory: AdvisoryWindow[] | undefined, isToday: boolean) => {
    const parts = [formatLongDateKey(dateKey)];
    if (isToday) parts.push('Today');
    if (dayEvents.length) {
      const cadence = dayEvents.filter((event) => event.kind === 'cadence').length;
      const postCount = dayEvents.length - cadence;
      parts.push(`${cadence} declared cadence slot${cadence === 1 ? '' : 's'}`);
      parts.push(`${postCount} observed post record${postCount === 1 ? '' : 's'}`);
    } else {
      parts.push(emptyLabel);
    }
    if (advisory) parts.push('Advisory optimal-time evidence');
    const warningCount = dayEvents.filter(
      (event) => event.warnings.some((code) => code !== 'DUPLICATE_CONTENT_AND_NEWS_SLOT'),
    ).length;
    if (warningCount) parts.push(`${warningCount} event${warningCount === 1 ? '' : 's'} with warnings`);
    return parts.join('. ');
  };

  const handleGridKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)) return;
    let next = focusDate;
    if (event.key === 'ArrowLeft') next = shiftDateKey(focusDate, -1);
    else if (event.key === 'ArrowRight') next = shiftDateKey(focusDate, 1);
    else if (event.key === 'ArrowUp') next = shiftDateKey(focusDate, -7);
    else if (event.key === 'ArrowDown') next = shiftDateKey(focusDate, 7);
    else if (event.key === 'Home') next = visibleDates[0];
    else if (event.key === 'End') next = visibleDates[visibleDates.length - 1];
    const target = event.currentTarget.querySelector<HTMLButtonElement>(`[data-calendar-date="${next}"]`);
    if (target) {
      event.preventDefault();
      setFocusDate(next);
      target.focus();
    }
  };

  const shiftPeriod = (delta: number) => {
    if (view === 'month') setAnchorDate((current) => shiftMonthKey(current, delta));
    else if (view === 'week') setAnchorDate((current) => shiftDateKey(current, delta * 7));
    else setAnchorDate((current) => shiftDateKey(current, delta * 14));
  };

  const goToday = () => {
    const today = todayKeyInTimeZone(displayTimeZone);
    setAnchorDate(view === 'month' ? startOfMonthKey(today) : today);
    setFocusDate(today);
  };

  const handleExport = () => {
    if (!exportableEvents.length) {
      onExported?.('No events with a valid instant in this view; nothing exported.');
      return;
    }
    const ics = buildICS(exportableEvents, {
      displayTimeZone,
      calendarName: 'KDO Schedule Projection',
    });
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `kdo-schedule-${visibleDates[0]}.ics`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    onExported?.(
      `Exported ${exportableEvents.length} event${exportableEvents.length === 1 ? '' : 's'} to ICS.`
      + (unexportableCount
        ? ` ${unexportableCount} event${unexportableCount === 1 ? '' : 's'} without a valid instant were not exported.`
        : ''),
    );
  };

  const selectedEvents = selectedDate ? (eventsByDate.get(selectedDate) ?? []) : [];
  const selectedCapacity = selectedDate
    ? capacityForDay(selectedDate, allEvents, brands)
    : null;
  const selectedAdvisory = selectedDate ? advisoryForDate(selectedDate, optimalWindows) : [];

  return (
    <section className="kdo-calendar" aria-labelledby="kdo-calendar-title">
      <header className="kdo-calendar-head">
        <div className="min-w-0">
          <div className="kdo-calendar-title-row">
            <CalendarDays className="h-4 w-4 shrink-0 text-cyan-300" aria-hidden="true" />
            <h2 id="kdo-calendar-title" className="kdo-calendar-title">Schedule calendar</h2>
            <Badge variant="cyan" size="sm">READ-ONLY</Badge>
            <Badge variant="outline" size="sm">NO MUTATION</Badge>
            {previewEvents.length > 0 && (
              <Badge variant="cyan" size="sm">PREVIEW · NOT SCHEDULED</Badge>
            )}
            {(postsState === 'OBSERVED' || postsState === 'STALE') && (
              <Badge variant="warning" size="sm">POSTS PARTIAL · NO DATE RANGE</Badge>
            )}
          </div>
          <p className="kdo-calendar-subtitle">
            Projection of declared cadence and observed post records. All times shown in {displayTimeZone}.
            No schedule is created or changed here.
          </p>
          <div className="kdo-calendar-provenance">
            <span>CADENCE <b>{scheduleState}</b> · GET /schedule · {formatObserved(scheduleObservedAt)}</span>
            <span>POSTS <b>{postsState}</b> · GET /posts · {formatObserved(postsObservedAt)}</span>
            <span>ADVISORY <b>{optimalState}</b> · GET /predictions/optimal-times · {formatObserved(optimalObservedAt)}</span>
            {previewEvents.length > 0 && <span>PREVIEW <b>NOT SCHEDULED</b> · {previewEvents.length} candidate slot{previewEvents.length === 1 ? '' : 's'}</span>}
            <span>WORKSPACE <b>{workspaceId || 'UNBOUND'}</b></span>
          </div>
        </div>

        <div className="kdo-calendar-controls">
          <div className="kdo-calendar-viewswitch" role="group" aria-label="Calendar view">
            {VIEWS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                className={cn('kdo-calendar-viewbtn', view === id && 'is-active')}
                aria-pressed={view === id}
                onClick={() => setView(id)}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                {label}
              </button>
            ))}
          </div>
          <label className="kdo-calendar-control">
            <span>Timezone</span>
            <select value={displayTimeZone} onChange={(event) => setDisplayTimeZone(event.target.value)}>
              {timezoneOptions.map((zone) => <option key={zone} value={zone}>{zone}</option>)}
            </select>
          </label>
          <label className="kdo-calendar-control">
            <span>Brand</span>
            <select value={brandFilter} onChange={(event) => setBrandFilter(event.target.value)}>
              <option value="all">All brands</option>
              {brands.map((brand) => (
                <option key={brand.brand_id} value={brand.brand_id}>{brand.brand_name || brand.brand_id}</option>
              ))}
            </select>
          </label>
          <label className="kdo-calendar-control">
            <span>Layer</span>
            <select value={layerFilter} onChange={(event) => setLayerFilter(event.target.value as CalendarLayerFilter)}>
              <option value="all">Cadence + posts</option>
              <option value="cadence">Cadence only</option>
              <option value="posts">Posts only</option>
            </select>
          </label>
          <label className="kdo-calendar-control">
            <span>Post status</span>
            <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as CalendarPostStatusFilter)}>
              <option value="all">All statuses</option>
              <option value="scheduled">Scheduled / queued</option>
              <option value="pending">Pending</option>
              <option value="published">Published</option>
              <option value="failed">Failed</option>
              <option value="draft">Draft</option>
            </select>
          </label>
          <Button
            variant="outline"
            size="sm"
            className="min-h-10 w-full sm:w-auto"
            icon={<Download className="h-3.5 w-3.5" />}
            disabled={!exportableEvents.length}
            onClick={handleExport}
            title={!exportableEvents.length ? 'No events with a valid instant in this view' : 'Export the current view as ICS'}
          >
            Export ICS
          </Button>
        </div>
      </header>

      <div className="kdo-calendar-toolbar">
        <div className="kdo-calendar-nav">
          <button type="button" className="kdo-calendar-iconbtn" onClick={() => shiftPeriod(-1)} aria-label="Previous period">
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button type="button" className="kdo-calendar-todaybtn" onClick={goToday}>Today</button>
          <button type="button" className="kdo-calendar-iconbtn" onClick={() => shiftPeriod(1)} aria-label="Next period">
            <ChevronRight className="h-4 w-4" />
          </button>
          <h3 className="kdo-calendar-period">{periodLabel}</h3>
        </div>
        <div className="kdo-calendar-legend" aria-label="Calendar legend">
          <span><i className="kdo-calendar-swatch is-content" /> Content</span>
          <span><i className="kdo-calendar-swatch is-news" /> News</span>
          <span><i className="kdo-calendar-swatch is-post" /> Post</span>
          <span><i className="kdo-calendar-swatch is-advisory" /> Advisory</span>
          <span><i className="kdo-calendar-swatch is-warning" /> Invalid / unknown</span>
          <span><i className="kdo-calendar-swatch is-preview" /> Preview · not scheduled</span>
        </div>
      </div>

      <p className="sr-only" aria-live="polite">
        Showing {periodLabel}. {visibleEventCount} events in view.
        {' '}{cadenceEvents.length} declared cadence slots and {postProjection.events.length} observed post records.
        {previewEvents.length > 0 ? ` ${previewEvents.length} preview candidate${previewEvents.length === 1 ? '' : 's'} not scheduled.` : ''}
      </p>

      {(scheduleState === 'STALE' || postsState === 'STALE') && (
        <div className="kdo-calendar-banner is-warning" role="status">
          <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <div>
            <strong>Last successful snapshot shown · not current</strong>
            <p>
              {scheduleState === 'STALE' ? `Cadence: ${scheduleError || 'latest refresh failed.'} ` : ''}
              {postsState === 'STALE' ? `Posts: ${postsError || 'latest refresh failed.'}` : ''}
              Refresh to verify current state.
            </p>
          </div>
        </div>
      )}

      {(scheduleState === 'UNAVAILABLE' || scheduleState === 'ERROR') && (
        <div className="kdo-calendar-banner is-error" role="alert">
          <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <div>
            <strong>Cadence layer unavailable</strong>
            <p>{scheduleError || 'GET /schedule did not return a recognised schedule collection.'} The post layer remains independent; do not treat missing cadence as an empty schedule.</p>
          </div>
        </div>
      )}

      {(postsState === 'UNAVAILABLE' || postsState === 'ERROR') && (
        <div className="kdo-calendar-banner is-warning" role="alert">
          <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <div>
            <strong>Post layer unavailable</strong>
            <p>{postsError || 'GET /posts did not return a recognised post collection.'} The cadence projection remains visible. Do not treat missing posts as an empty post layer.</p>
          </div>
        </div>
      )}

      {optimalState === 'UNAVAILABLE' && (
        <div className="kdo-calendar-banner is-warning" role="status">
          <Info className="h-4 w-4 shrink-0" aria-hidden="true" />
          <div>
            <strong>Advisory layer unavailable</strong>
            <p>{optimalError || 'GET /predictions/optimal-times did not return a recognised advisory payload.'} No optimal-time shading is shown.</p>
          </div>
        </div>
      )}

      {recurringConflicts.length > 0 && (
        <div className="kdo-calendar-banner is-warning" role="status">
          <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <div>
            <strong>Recurring cadence conflict</strong>
            <p>
              {recurringConflicts.length} declared slot{recurringConflicts.length === 1 ? '' : 's'} configured as both
              content and news. One slot is shown per time; open a day for the conflict detail.
            </p>
            <ul>
              {recurringConflicts.slice(0, 3).map((conflict) => (
                <li key={conflict.key}>{conflict.brand} · {conflict.time}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {brandFilter !== 'all' && postProjection.events.length > 0 && layerFilter !== 'cadence' && (
        <p className="kdo-calendar-note">
          <Info className="h-3.5 w-3.5" aria-hidden="true" />
          Brand filter applies to cadence only. Post records do not carry brand attribution and remain visible.
        </p>
      )}

      {optimalState === 'OBSERVED' && (
        <p className="kdo-calendar-note is-advisory">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          Advisory shading is prediction evidence, not a schedule, approval or execution claim.
        </p>
      )}

      {view === 'month' && monthGrid && (
        <div
          role="grid"
          aria-label={`${monthGrid.monthLabel} schedule calendar`}
          tabIndex={0}
          className="kdo-calendar-grid"
          onKeyDown={handleGridKeyDown}
        >
          <div role="row" className="kdo-calendar-weekdays">
            {getWeekdayLabels(1).map((label) => (
              <div role="columnheader" key={label} className="kdo-calendar-weekday">{label}</div>
            ))}
          </div>
          {monthGrid.weeks.map((week) => (
            <div role="row" className="kdo-calendar-week" key={week[0]}>
              {week.map((dateKey) => {
                const dayEvents = eventsByDate.get(dateKey) ?? [];
                const advisory = advisoryByDate.get(dateKey);
                const outside = dateKey.slice(0, 7) !== anchorDate.slice(0, 7);
                const isToday = dateKey === todayKey;
                const hasWarnings = dayEvents.some(
                  (event) => event.warnings.some((code) => code !== 'DUPLICATE_CONTENT_AND_NEWS_SLOT'),
                );
                return (
                  <div role="gridcell" key={dateKey}>
                    <button
                      type="button"
                      className={cn(
                        'kdo-calendar-day',
                        outside && 'is-outside',
                        isToday && 'is-today',
                        selectedDate === dateKey && 'is-selected',
                        advisory && 'has-advisory',
                        hasWarnings && 'has-warnings',
                      )}
                      aria-label={dayAriaLabel(dateKey, dayEvents, advisory, isToday)}
                      aria-current={isToday ? 'date' : undefined}
                      data-calendar-date={dateKey}
                      tabIndex={focusDate === dateKey ? 0 : -1}
                      onFocus={() => setFocusDate(dateKey)}
                      onClick={() => setSelectedDate(dateKey)}
                    >
                      <div className="kdo-calendar-dayhead">
                        <span className="kdo-calendar-daynum">{Number(dateKey.slice(8, 10))}</span>
                        <span className="kdo-calendar-dayflags">
                          {isToday && <TodayMarker />}
                          {advisory && <span className="kdo-calendar-advisory-dot" title="Advisory optimal-time evidence" />}
                          {hasWarnings && (
                            <span className="kdo-calendar-daywarn" title="Contains timestamp, timezone or duplicate-slot warnings">
                              <AlertTriangle aria-hidden="true" />
                            </span>
                          )}
                        </span>
                      </div>
                      <div className="kdo-calendar-chips">
                        {dayEvents.slice(0, 3).map((event) => (
                          <CalendarEventChip key={event.id} event={event} />
                        ))}
                      </div>
                      <div className="kdo-calendar-dots" aria-hidden="true">
                        {dayEvents.slice(0, 3).map((event) => (
                          <span key={event.id} className={cn('kdo-calendar-dot', `is-${eventTone(event)}`)} />
                        ))}
                      </div>
                      {dayEvents.length > 3 && (
                        <span className="kdo-calendar-more">
                          +{dayEvents.length - 3}<span className="kdo-calendar-more-label"> more</span>
                        </span>
                      )}
                      {dayEvents.length === 0 && (
                        <span className={cn('kdo-calendar-none', anyLayerUnavailable && 'is-warning')}>{emptyLabel}</span>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      )}

      {view === 'week' && (
        <div className="kdo-calendar-weekview">
          {visibleDates.map((dateKey) => {
            const dayEvents = eventsByDate.get(dateKey) ?? [];
            const advisory = advisoryByDate.get(dateKey);
            const isToday = dateKey === todayKey;
            return (
              <section key={dateKey} className={cn('kdo-calendar-weekcolumn', isToday && 'is-today')}>
                <button
                  type="button"
                  className="kdo-calendar-weekhead"
                  onClick={() => setSelectedDate(dateKey)}
                  aria-label={`Open ${formatLongDateKey(dateKey)}${isToday ? ', today' : ''}`}
                >
                  <span className="kdo-calendar-weekdate">{formatDateKeyLabel(dateKey)}{isToday && <TodayMarker compact />}</span>
                  <span className="kdo-calendar-weekmeta">
                    {dayEvents.length ? `${dayEvents.length} events` : emptyLabel}
                    {advisory ? ' · ADVISORY' : ''}
                  </span>
                </button>
                <div className="kdo-calendar-weekbody">
                  {dayEvents.length ? dayEvents.map((event) => (
                    <CalendarEventChip
                      key={event.id}
                      event={event}
                      interactive
                      showTitle
                      onOpen={() => setSelectedDate(dateKey)}
                    />
                  )) : (
                    <span className={cn('kdo-calendar-none', anyLayerUnavailable && 'is-warning')}>{emptyLabel}</span>
                  )}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {view === 'agenda' && (
        <div className="kdo-calendar-agenda">
          {visibleDates.map((dateKey) => {
            const dayEvents = eventsByDate.get(dateKey) ?? [];
            const advisory = advisoryByDate.get(dateKey);
            const isToday = dateKey === todayKey;
            return (
              <section key={dateKey} className={cn('kdo-calendar-agenda-day', isToday && 'is-today')}>
                <button
                  type="button"
                  className="kdo-calendar-agenda-head"
                  onClick={() => setSelectedDate(dateKey)}
                  aria-label={`Open ${formatLongDateKey(dateKey)}${isToday ? ', today' : ''}`}
                >
                  <span className="kdo-calendar-agenda-date">{formatDateKeyLabel(dateKey)}{isToday && <TodayMarker compact />}</span>
                  <span className="kdo-calendar-agenda-meta">
                    {dayEvents.length ? `${dayEvents.length} events` : emptyLabel}
                    {advisory ? ' · ADVISORY' : ''}
                  </span>
                </button>
                {dayEvents.length > 0 && (
                  <div className="kdo-calendar-agenda-body">
                    {dayEvents.map((event) => (
                      <CalendarEventChip
                        key={event.id}
                        event={event}
                        interactive
                        showTitle
                        onOpen={() => setSelectedDate(dateKey)}
                      />
                    ))}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      {postProjection.unparsed.length > 0 && (
        <div className="kdo-calendar-banner is-warning" role="alert">
          <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <div>
            <strong>
              {postProjection.unparsed.length} scheduled/queued post record
              {postProjection.unparsed.length === 1 ? '' : 's'} have no parseable timestamp
            </strong>
            <p>They are not placed on the calendar. No synthetic timestamp was generated.</p>
            <ul>
              {postProjection.unparsed.slice(0, 3).map((item) => (
                <li key={item.postId}>{item.postId} · {item.status} · {item.raw || 'EMPTY'} · {item.reason}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      <div className="kdo-calendar-footer">
        <span>
          {visibleEventCount} event{visibleEventCount === 1 ? '' : 's'} in view
          {' '}· {cadenceEvents.length} declared cadence slot{cadenceEvents.length === 1 ? '' : 's'}
          {' '}· {postProjection.events.length} observed post record{postProjection.events.length === 1 ? '' : 's'}
          {anyLayerLoading ? ' · counts partial while a layer loads' : ''}
        </span>
        <span>
          {unexportableCount
            ? `${unexportableCount} without a valid instant · not exported`
            : 'All visible events have a valid instant'}
        </span>
      </div>

      {selectedDate && selectedCapacity && (
        <ScheduleDetailDrawer
          dateKey={selectedDate}
          events={selectedEvents}
          allEventCount={allEvents.filter((event) => event.dateKey === selectedDate).length}
          capacity={selectedCapacity}
          advisory={selectedAdvisory}
          displayTimeZone={displayTimeZone}
          unparsed={postProjection.unparsed}
          scheduleState={scheduleState}
          postsState={postsState}
          optimalState={optimalState}
          onClose={closeDay}
        />
      )}
    </section>
  );
}

export function CalendarEventChip({
  event,
  interactive = false,
  onOpen,
  showTitle = false,
}: {
  event: SchedulerCalendarEvent;
  interactive?: boolean;
  onOpen?: () => void;
  showTitle?: boolean;
}) {
  const tone = eventTone(event);
  const time = event.displayTime
    ? `${event.displayTime}${event.status === 'TIMEZONE_UNKNOWN' ? ' TZ?' : ''}`
    : event.status === 'INVALID_TIME'
      ? 'INVALID'
      : 'TIME ?';
  const label = event.kind === 'preview'
    ? `PREVIEW · ${event.brandName || event.brandId || 'brand'}`
    : event.kind === 'cadence'
      ? (event.brandName || event.brandId || 'brand')
      : (showTitle ? event.title : (event.channel || 'post'));
  const visibleWarnings = event.warnings.filter((code) => code !== 'DUPLICATE_CONTENT_AND_NEWS_SLOT');
  const hasVisibleWarnings = visibleWarnings.length > 0;
  const title = `${formatLongDateKey(event.dateKey)} · ${time} · ${label} · ${eventStatusLabel(event)} · ${event.provenance}`;
  const body = (
    <>
      <span className="kdo-calendar-chip-time">{time}</span>
      <span className="kdo-calendar-chip-label">{label}</span>
      {hasVisibleWarnings && <AlertTriangle className="kdo-calendar-chip-warn" aria-hidden="true" />}
    </>
  );

  if (interactive && onOpen) {
    return (
      <button
        type="button"
        className={cn('kdo-calendar-chip', `is-${tone}`, hasVisibleWarnings && 'has-warning')}
        title={title}
        aria-label={title}
        onClick={(clickEvent) => {
          clickEvent.stopPropagation();
          onOpen();
        }}
      >
        {body}
      </button>
    );
  }

  return (
    <span className={cn('kdo-calendar-chip', `is-${tone}`, hasVisibleWarnings && 'has-warning')} title={title}>
      {body}
    </span>
  );
}

function DrawerSection({ title, meta, children }: { title: string; meta?: string; children: React.ReactNode }) {
  return (
    <section className="kdo-calendar-drawer-section">
      <div className="kdo-calendar-drawer-sectionhead">
        <h4>{title}</h4>
        {meta && <span>{meta}</span>}
      </div>
      {children}
    </section>
  );
}

function Stat({ label, value, tone = 'default' }: { label: string; value: string; tone?: 'default' | 'warning' | 'error' }) {
  return (
    <div className={cn('kdo-calendar-stat', tone !== 'default' && `is-${tone}`)}>
      <span>{label}</span>
      <b>{value}</b>
    </div>
  );
}

export function ScheduleDetailPanel({
  dateKey,
  events,
  allEventCount,
  capacity,
  advisory,
  displayTimeZone,
  unparsed,
  scheduleState,
  postsState,
  optimalState,
  onClose,
  closeButtonRef,
}: {
  dateKey: string;
  events: SchedulerCalendarEvent[];
  allEventCount: number;
  capacity: DayCapacity;
  advisory: AdvisoryWindow[];
  displayTimeZone: string;
  unparsed: UnparsedPostTimestamp[];
  scheduleState: CalendarLayerState;
  postsState: CalendarLayerState;
  optimalState: CalendarLayerState;
  onClose: () => void;
  closeButtonRef?: React.RefObject<HTMLButtonElement | null>;
}) {
  const cadenceEvents = events.filter((event) => event.kind === 'cadence');
  const postEvents = events.filter((event) => event.kind === 'post');
  const previewEvents = events.filter((event) => event.kind === 'preview');
  const warnings = events.flatMap((event) => event.warnings.map((code) => ({
    key: `${event.id}:${code}`,
    code,
    label: warningLabel(code),
    event,
  })));

  return (
    <section
        className="kdo-calendar-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="kdo-calendar-detail-title"
      >
        <header className="kdo-calendar-drawer-head">
          <div className="min-w-0">
            <div className="kdo-calendar-kicker">DAY DETAIL · {displayTimeZone}</div>
            <h3 id="kdo-calendar-detail-title">{formatLongDateKey(dateKey)}</h3>
            <p>Read-only projection. No schedule is created or changed here.</p>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            className="kdo-calendar-close"
            onClick={onClose}
            aria-label="Close day detail"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="kdo-calendar-drawer-body">
          <div className="kdo-calendar-stategrid">
            <LayerStateBadge label="Cadence" state={scheduleState} />
            <LayerStateBadge label="Posts" state={postsState} />
            <LayerStateBadge label="Advisory" state={optimalState} />
            {allEventCount !== events.length && (
              <Badge variant="warning" size="sm">FILTERED VIEW</Badge>
            )}
          </div>

          <DrawerSection title="Capacity reference" meta="workspace aggregate">
            <div className="kdo-calendar-statgrid">
              <Stat label="Declared slots" value={String(capacity.declaredSlots)} />
              <Stat label="Scheduled posts" value={String(capacity.scheduledPosts)} />
              <Stat label="Published" value={String(capacity.publishedPosts)} />
              <Stat label="Failed" value={String(capacity.failedPosts)} tone={capacity.failedPosts > 0 ? 'error' : 'default'} />
            </div>
            <p className="kdo-calendar-drawer-note">
              Brand daily cap reference: {capacity.capTotal == null ? 'UNKNOWN' : capacity.capTotal}
              {capacity.capPartial ? ' · PARTIAL (some caps unknown)' : ''}.
              Post records do not carry brand attribution, so no per-brand over-cap claim is made.
            </p>
            <div className="kdo-calendar-caprows">
              {capacity.brandCaps.length ? capacity.brandCaps.map((brand) => (
                <div key={brand.brandId} className="kdo-calendar-caprow">
                  <span>{brand.brandName}</span>
                  <span>{brand.cap == null ? 'CAP UNKNOWN' : `${brand.postsToday ?? '—'} / ${brand.cap} today`}</span>
                </div>
              )) : <p className="kdo-calendar-drawer-note">No brand scheduler records observed.</p>}
            </div>
          </DrawerSection>

          {previewEvents.length > 0 && (
            <DrawerSection title="Preview · not scheduled" meta={`${previewEvents.length} candidate slot${previewEvents.length === 1 ? '' : 's'}`}>
              <div className="kdo-calendar-detail-list">
                {previewEvents.map((event) => (
                  <div key={event.id} className="kdo-calendar-detail-row">
                    <div className="kdo-calendar-detail-main">
                      <span className={cn('kdo-calendar-swatch', `is-${eventTone(event)}`)} />
                      <div>
                        <strong>{event.brandName}</strong>
                        <span>{event.type === 'news' ? 'News' : 'Content'} preview · {event.brandLocalTime} {event.brandTimeZone || 'timezone unknown'} · NOT SCHEDULED</span>
                      </div>
                    </div>
                    <div className="kdo-calendar-detail-meta">
                      <span>{event.displayTime ? `${event.displayTime} ${displayTimeZone}` : eventStatusLabel(event)}</span>
                      <span>{event.instant ? `${event.instant.toISOString()} UTC` : 'NO VALID INSTANT'}</span>
                    </div>
                  </div>
                ))}
              </div>
              <p className="kdo-calendar-drawer-note is-advisory">
                PREVIEW ONLY — this candidate is not a schedule, admission, approval or execution claim.
              </p>
            </DrawerSection>
          )}

          <DrawerSection title="Declared cadence projection" meta={`${cadenceEvents.length} slot${cadenceEvents.length === 1 ? '' : 's'}`}>
            {cadenceEvents.length ? (
              <div className="kdo-calendar-detail-list">
                {cadenceEvents.map((event) => (
                  <div key={event.id} className="kdo-calendar-detail-row">
                    <div className="kdo-calendar-detail-main">
                      <span className={cn('kdo-calendar-swatch', `is-${eventTone(event)}`)} />
                      <div>
                        <strong>{event.brandName}</strong>
                        <span>{event.warnings.includes('DUPLICATE_CONTENT_AND_NEWS_SLOT') ? 'Content + News' : event.type === 'news' ? 'News' : 'Content'} · {event.brandLocalTime} {event.brandTimeZone || 'timezone unknown'}</span>
                      </div>
                    </div>
                    <div className="kdo-calendar-detail-meta">
                      <span>{event.displayTime ? `${event.displayTime} ${displayTimeZone}` : eventStatusLabel(event)}</span>
                      <span>{event.instant ? `${event.instant.toISOString()} UTC` : 'NO VALID INSTANT'}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="kdo-calendar-drawer-note">{emptyMessageFor(scheduleState, 'No declared cadence for this date.')}</p>
            )}
          </DrawerSection>

          <DrawerSection title="Observed post records" meta={`${postEvents.length} record${postEvents.length === 1 ? '' : 's'}`}>
            {postEvents.length ? (
              <div className="kdo-calendar-detail-list">
                {postEvents.map((event) => (
                  <div key={event.id} className="kdo-calendar-detail-row">
                    <div className="kdo-calendar-detail-main">
                      <span className={cn('kdo-calendar-swatch', `is-${eventTone(event)}`)} />
                      <div>
                        <strong>{event.title}</strong>
                        <span>{event.channel || 'channel unknown'} · {eventStatusLabel(event)} · {event.postId}</span>
                      </div>
                    </div>
                    <div className="kdo-calendar-detail-meta">
                      <span>{event.displayTime ? `${event.displayTime} ${displayTimeZone}` : 'TIME UNKNOWN'}</span>
                      <span>{event.instant ? `${event.instant.toISOString()} UTC` : 'NO VALID INSTANT'}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="kdo-calendar-drawer-note">{emptyMessageFor(postsState, 'No observed post records for this date.')}</p>
            )}
          </DrawerSection>

          <DrawerSection title="Advisory optimal-time evidence" meta="prediction only">
            {optimalState === 'OBSERVED' && advisory.length ? (
              <div className="kdo-calendar-advisory-list">
                {advisory.map((window) => (
                  <div key={`${window.day}:${window.hour ?? 'unknown'}:${window.score ?? 'unknown'}`} className="kdo-calendar-advisory-row">
                    <span>{window.day}{window.hour == null ? ' · time unknown' : ` · ${String(window.hour).padStart(2, '0')}:00`}</span>
                    <span>{window.score == null ? 'SCORE UNKNOWN' : `score ${window.score.toFixed(2)}`}</span>
                    {window.confidence != null && <span>confidence {(window.confidence * 100).toFixed(0)}%</span>}
                    {window.isOptimal && <Badge variant="cyan" size="sm">OPTIMAL</Badge>}
                  </div>
                ))}
              </div>
            ) : (
              <p className="kdo-calendar-drawer-note">
                {optimalState === 'OBSERVED'
                  ? 'No advisory optimal-time evidence for this weekday.'
                  : emptyMessageFor(optimalState, 'No advisory optimal-time evidence for this weekday.')}
              </p>
            )}
            <p className="kdo-calendar-drawer-note is-advisory">
              ADVISORY — prediction evidence, not a schedule, approval or execution claim.
            </p>
          </DrawerSection>

          <DrawerSection title="Warnings" meta={`${warnings.length + unparsed.length} observed`}>
            {warnings.length || unparsed.length ? (
              <div className="kdo-calendar-warninglist">
                {warnings.map((warning) => (
                  <div key={warning.key} className="kdo-calendar-warningrow">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <div>
                      <strong>{warning.label}</strong>
                      <span>{warning.event.kind === 'cadence' ? warning.event.brandName : warning.event.title} · {warning.code}</span>
                    </div>
                  </div>
                ))}
                {unparsed.map((item) => (
                  <div key={`unparsed:${item.postId}`} className="kdo-calendar-warningrow">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <div>
                      <strong>Post timestamp cannot be placed on the calendar.</strong>
                      <span>{item.postId} · {item.status} · {item.raw || 'EMPTY'} · {item.reason}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="kdo-calendar-drawer-note">No timestamp or timezone warnings observed.</p>
            )}
          </DrawerSection>

          <div className="kdo-calendar-boundary">
            <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
            <div>
              <strong>Scheduling mutation unavailable</strong>
              <p>
                Creating, editing, pausing or resuming a schedule requires a governed KCPG command.
                The current registry does not advertise one. Draft creation is available in Posts;
                this calendar does not dispatch.
              </p>
            </div>
          </div>
        </div>
      </section>
  );
}

export function ScheduleDetailDrawer({
  dateKey,
  events,
  allEventCount,
  capacity,
  advisory,
  displayTimeZone,
  unparsed,
  scheduleState,
  postsState,
  optimalState,
  onClose,
}: {
  dateKey: string;
  events: SchedulerCalendarEvent[];
  allEventCount: number;
  capacity: DayCapacity;
  advisory: AdvisoryWindow[];
  displayTimeZone: string;
  unparsed: UnparsedPostTimestamp[];
  scheduleState: CalendarLayerState;
  postsState: CalendarLayerState;
  optimalState: CalendarLayerState;
  onClose: () => void;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const lastFocus = useRef<HTMLElement | null>(null);

  useEffect(() => {
    lastFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeRef.current?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
        return;
      }
      if (event.key !== 'Tab') return;
      const panel = closeRef.current?.closest('.kdo-calendar-drawer') as HTMLElement | null;
      if (!panel) return;
      const focusable = panel.querySelectorAll<HTMLElement>(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
      );
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKeyDown);
      lastFocus.current?.focus();
    };
  }, [onClose]);

  return createPortal(
    <div
      className="kdo-calendar-drawer-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <ScheduleDetailPanel
        dateKey={dateKey}
        events={events}
        allEventCount={allEventCount}
        capacity={capacity}
        advisory={advisory}
        displayTimeZone={displayTimeZone}
        unparsed={unparsed}
        scheduleState={scheduleState}
        postsState={postsState}
        optimalState={optimalState}
        onClose={onClose}
        closeButtonRef={closeRef}
      />
    </div>,
    document.body,
  );
}
