import fs from 'node:fs';
import assert from 'node:assert/strict';
import {
  advisoryForDate,
  asCalendarList,
  buildCadenceEvents,
  buildICS,
  buildMonthGrid,
  buildPostEvents,
  capacityForDay,
  indexEventsByDate,
  parseAdvisoryWindows,
  parseScheduledTime,
  zonedTimeToUtc,
} from '../src/lib/schedulerCalendar.ts';

const view = fs.readFileSync('src/components/scheduler/SchedulerCalendarView.tsx', 'utf8');
const container = fs.readFileSync('src/components/scheduler/SchedulerCalendar.tsx', 'utf8');
const page = fs.readFileSync('src/pages/Scheduler/index.tsx', 'utf8');
const lib = fs.readFileSync('src/lib/schedulerCalendar.ts', 'utf8');
const css = fs.readFileSync('src/styles/scheduler-calendar.css', 'utf8');
const indexCss = fs.readFileSync('src/index.css', 'utf8');
const pkg = fs.readFileSync('package.json', 'utf8');

const checks = [];
const check = (name, fn) => {
  try {
    fn();
    checks.push([name, true]);
  } catch (error) {
    checks.push([name, false, error instanceof Error ? error.message : String(error)]);
  }
};

check('month grid is a stable six-week civil grid', () => {
  const grid = buildMonthGrid(2026, 12);
  assert.equal(grid.dates.length, 42);
  assert.equal(grid.weeks.length, 6);
  assert.equal(grid.dates[0], '2026-11-30');
  assert.equal(grid.dates[41], '2027-01-10');
  assert.match(grid.monthLabel, /December 2026/);
});

check('timezone conversion handles summer and winter offsets', () => {
  const summer = zonedTimeToUtc(2026, 7, 1, 12, 0, 'Europe/London');
  assert.equal(summer.invalid, false);
  assert.equal(summer.ambiguous, false);
  assert.equal(summer.date?.toISOString(), '2026-07-01T11:00:00.000Z');
  const winter = zonedTimeToUtc(2026, 12, 1, 12, 0, 'Europe/London');
  assert.equal(winter.date?.toISOString(), '2026-12-01T12:00:00.000Z');
});

check('DST spring-forward gap is invalid, not silently shifted', () => {
  const gap = zonedTimeToUtc(2026, 3, 29, 1, 30, 'Europe/London');
  assert.equal(gap.invalid, true);
  assert.equal(gap.date, null);
  assert.equal(gap.reason, 'NONEXISTENT_LOCAL_TIME');
});

check('DST fall-back ambiguity is marked and resolves to the earlier instant', () => {
  const ambiguous = zonedTimeToUtc(2026, 10, 25, 1, 30, 'Europe/London');
  assert.equal(ambiguous.invalid, false);
  assert.equal(ambiguous.ambiguous, true);
  assert.equal(ambiguous.date?.toISOString(), '2026-10-25T00:30:00.000Z');
});

check('scheduled timestamps parse offsets, local times, dates and invalid values distinctly', () => {
  assert.equal(parseScheduledTime('2026-12-24T09:00:00Z').kind, 'instant');
  const offset = parseScheduledTime('2026-12-24T09:00:00+05:30');
  assert.equal(offset.kind, 'instant');
  assert.equal(offset.date?.toISOString(), '2026-12-24T03:30:00.000Z');
  assert.equal(parseScheduledTime('2026-12-24T09:00:00').kind, 'local');
  assert.equal(parseScheduledTime('2026-12-24').kind, 'date-only');
  assert.equal(parseScheduledTime('—').kind, 'invalid');
  assert.equal(parseScheduledTime('12/24/2026 09:00').kind, 'invalid');
});

check('cadence conversion keeps brand-local provenance and display-time placement', () => {
  const events = buildCadenceEvents([
    {
      brand_id: 'b1', brand_name: 'KDO Ops', timezone: 'Europe/London',
      content_hours: [9, 12], news_hours: [9], max_posts_per_day: 5, posts_today: 2,
    },
  ], ['2026-12-24'], 'UTC');
  assert.equal(events.length, 2);
  const nine = events.find((event) => event.brandLocalTime === '09:00');
  assert.ok(nine);
  assert.equal(nine.status, 'DECLARED');
  assert.equal(nine.dateKey, '2026-12-24');
  assert.equal(nine.displayTime, '09:00');
  assert.equal(nine.instant?.toISOString(), '2026-12-24T09:00:00.000Z');
  assert.ok(nine.warnings.includes('DUPLICATE_CONTENT_AND_NEWS_SLOT'));
});

check('missing brand timezone is UNKNOWN, not treated as UTC', () => {
  const events = buildCadenceEvents([
    { brand_id: 'b2', brand_name: 'Media', timezone: null, content_hours: [9], news_hours: [] },
  ], ['2026-12-24'], 'UTC');
  assert.equal(events.length, 1);
  assert.equal(events[0].status, 'TIMEZONE_UNKNOWN');
  assert.equal(events[0].instant, null);
  assert.ok(events[0].warnings.includes('BRAND_TIMEZONE_UNKNOWN_OR_INVALID'));
});

check('post projection distinguishes valid, offset-less and unparseable records', () => {
  const result = buildPostEvents([
    { id: 'p1', title: 'Launch', channel: 'LinkedIn', status: 'scheduled', scheduledTime: '2026-12-24T09:00:00Z' },
    { id: 'p2', title: 'No tz', channel: 'X', status: 'scheduled', scheduledTime: '2026-12-24T10:00:00' },
    { id: 'p3', title: 'Bad', channel: 'X', status: 'queued', scheduledTime: '—' },
    { id: 'p4', title: 'Published', channel: 'Blog', status: 'published', scheduledTime: '2026-12-01T08:00:00Z' },
  ], 'UTC');
  assert.equal(result.events.length, 3);
  assert.equal(result.unparsed.length, 1);
  assert.equal(result.unparsed[0].postId, 'p3');
  assert.ok(result.events.find((event) => event.postId === 'p2')?.warnings.includes('TIMEZONE_UNKNOWN'));
});

check('unknown timestamps sort after valid instants', () => {
  const cadence = buildCadenceEvents([
    { brand_id: 'b1', brand_name: 'KDO Ops', timezone: 'Europe/London', content_hours: [9], news_hours: [] },
  ], ['2026-12-24'], 'UTC');
  const posts = buildPostEvents([
    { id: 'p1', title: 'Launch', channel: 'LinkedIn', status: 'scheduled', scheduledTime: '2026-12-24T09:00:00Z' },
    { id: 'p2', title: 'No tz', channel: 'X', status: 'scheduled', scheduledTime: '2026-12-24T10:00:00' },
  ], 'UTC').events;
  const index = indexEventsByDate([...cadence, ...posts]);
  const day = index.get('2026-12-24');
  assert.ok(day?.length);
  assert.equal(day[day.length - 1].postId, 'p2');
});

check('capacity reference is aggregate and marks partial brand caps', () => {
  const cadence = buildCadenceEvents([
    { brand_id: 'b1', brand_name: 'KDO Ops', timezone: 'Europe/London', content_hours: [9], news_hours: [], max_posts_per_day: 5, posts_today: 2 },
  ], ['2026-12-24'], 'UTC');
  const posts = buildPostEvents([
    { id: 'p1', title: 'Launch', channel: 'LinkedIn', status: 'scheduled', scheduledTime: '2026-12-24T09:00:00Z' },
  ], 'UTC').events;
  const capacity = capacityForDay('2026-12-24', [...cadence, ...posts], [
    { brand_id: 'b1', brand_name: 'KDO Ops', max_posts_per_day: 5, posts_today: 2 },
    { brand_id: 'b2', brand_name: 'Media', max_posts_per_day: null, posts_today: null },
  ]);
  assert.equal(capacity.declaredSlots, 1);
  assert.equal(capacity.scheduledPosts, 1);
  assert.equal(capacity.capTotal, 5);
  assert.equal(capacity.capPartial, true);
});

check('advisory windows parse and match weekday evidence', () => {
  const windows = parseAdvisoryWindows({
    slots: [
      { day: 'Thursday', hour: '09:00', score: 0.9, is_optimal: true, confidence: 0.8 },
      { day: 'Monday', hour: 14, score: 0.7 },
    ],
  });
  assert.equal(windows.length, 2);
  assert.equal(windows[0].hour, 9);
  assert.equal(windows[0].isOptimal, true);
  const thursday = advisoryForDate('2026-12-24', windows);
  assert.equal(thursday.length, 1);
  assert.equal(thursday[0].score, 0.9);
});

check('ICS export is read-only, provenance-labelled and escapes text', () => {
  const events = buildPostEvents([
    { id: 'p1', title: 'Launch, review; note', channel: 'LinkedIn', status: 'scheduled', scheduledTime: '2026-12-24T09:00:00Z' },
  ], 'UTC').events;
  const ics = buildICS(events, {
    displayTimeZone: 'UTC',
    calendarName: 'KDO, Test; Calendar',
    now: new Date('2026-12-08T00:00:00Z'),
  });
  assert.ok(ics.includes('BEGIN:VCALENDAR'));
  assert.ok(ics.includes('X-KDO-PROVENANCE:OBSERVED_POST'));
  assert.ok(ics.includes('DTSTART:20261224T090000Z'));
  assert.ok(ics.includes('STATUS:TENTATIVE'));
  assert.ok(ics.includes('X-WR-CALNAME:KDO\\, Test\\; Calendar'));
  assert.ok(ics.includes('Launch\\, review\\; note'));
  const invalidOnly = buildICS(events.filter((event) => !event.instant), { displayTimeZone: 'UTC' });
  assert.ok(!invalidOnly.includes('BEGIN:VEVENT'));
});

check('collection envelopes are accepted without inventing records', () => {
  assert.equal(asCalendarList({ posts: [] }, ['posts'])?.length, 0);
  assert.equal(asCalendarList({ data: { items: [] } }, ['items'])?.length, 0);
  assert.equal(asCalendarList(null, ['posts']), null);
});

check('calendar view has no API import or mutation path', () => {
  assert.ok(!view.includes("from '../../lib/apiClient'"));
  assert.ok(!view.includes('useBackendQuery'));
  assert.ok(!view.includes('triggerBrandPost'));
  assert.ok(!view.includes('createPost'));
  assert.ok(!view.includes('runGovernedCommand'));
  assert.ok(!view.includes('dispatchGovernedCommand'));
});

check('month grid is an accessible grid with today semantics and a visible tab stop', () => {
  assert.ok(view.includes('role="grid"'));
  assert.ok(view.includes('role="row"'));
  assert.ok(view.includes('role="gridcell"'));
  assert.ok(view.includes("aria-current={isToday ? 'date' : undefined}"));
  assert.ok(view.includes('aria-label={dayAriaLabel'));
  assert.ok(view.includes('visibleDates.includes(focusDate)'));
  assert.ok(view.includes('setFocusDate(firstInMonth || visibleDates[0])'));
});

check('calendar exposes month, week and agenda views', () => {
  assert.ok(view.includes("id: 'month'"));
  assert.ok(view.includes("id: 'week'"));
  assert.ok(view.includes("id: 'agenda'"));
  assert.ok(view.includes('aria-pressed={view === id}'));
});

check('calendar states are explicit', () => {
  for (const state of ['LOADING', 'OBSERVED', 'EMPTY', 'STALE', 'UNAVAILABLE', 'ERROR', 'UNBOUND']) {
    assert.ok(lib.includes(`'${state}'`), `missing state ${state}`);
  }
  assert.ok(view.includes('counts partial while a layer loads'));
});

check('calendar labels read-only and no-mutation boundaries', () => {
  assert.ok(view.includes('READ-ONLY'));
  assert.ok(view.includes('NO MUTATION'));
  assert.ok(view.includes('Scheduling mutation unavailable'));
  assert.ok(view.includes('does not advertise one'));
});

check('calendar labels the post date-range limitation', () => {
  assert.ok(view.includes('POSTS PARTIAL'));
  assert.ok(view.includes('NO DATE RANGE'));
  assert.ok(view.includes('Post records do not carry brand attribution'));
});

check('advisory evidence is labelled prediction-only', () => {
  assert.ok(view.includes('Advisory shading is prediction evidence'));
  assert.ok(view.includes('ADVISORY — prediction evidence, not a schedule, approval or execution claim'));
});

check('missing posts are not reported as empty', () => {
  assert.ok(view.includes('Do not treat missing posts as an empty post layer'));
  assert.ok(view.includes('Post layer unavailable'));
});

check('calendar exposes timezone, brand, layer and status filters', () => {
  assert.ok(view.includes('Timezone'));
  assert.ok(view.includes('setDisplayTimeZone'));
  assert.ok(view.includes('All brands'));
  assert.ok(view.includes('Cadence + posts'));
  assert.ok(view.includes('Post status'));
});

check('calendar exposes ICS export', () => {
  assert.ok(view.includes('Export ICS'));
  assert.ok(lib.includes('BEGIN:VCALENDAR'));
  assert.ok(lib.includes('X-KDO-PROVENANCE'));
});

check('invalid and unknown timestamps are explicitly marked', () => {
  assert.ok(lib.includes('TIMEZONE_UNKNOWN'));
  assert.ok(lib.includes('INVALID_TIME'));
  assert.ok(lib.includes('AMBIGUOUS'));
  assert.ok(view.includes('No synthetic timestamp was generated'));
});

check('recurring cadence conflicts are consolidated and explained', () => {
  assert.ok(view.includes('Recurring cadence conflict'));
  assert.ok(lib.includes('DUPLICATE_CONTENT_AND_NEWS_SLOT'));
  assert.ok(view.includes('One slot is shown per time'));
});

check('calendar isolates per-source failures', () => {
  assert.ok(view.includes('Cadence layer unavailable'));
  assert.ok(view.includes('Post layer unavailable'));
  assert.ok(view.includes('Advisory layer unavailable'));
});

check('day drawer is labelled, modal, focus-trapped and Escape-dismissible', () => {
  assert.ok(view.includes('aria-modal="true"'));
  assert.ok(view.includes("event.key === 'Escape'"));
  assert.ok(view.includes("event.key !== 'Tab'"));
  assert.ok(view.includes('focusable[focusable.length - 1]'));
  assert.ok(view.includes('aria-labelledby="kdo-calendar-detail-title"'));
  assert.ok(view.includes('aria-label="Close day detail"'));
});

check('scheduler page wires the calendar', () => {
  assert.ok(page.includes('<SchedulerCalendar'));
  assert.ok(page.includes('scheduleState={schedulerState}'));
});

check('container reads posts and advisory endpoints with workspace-scoped keys', () => {
  assert.ok(container.includes('api.getPosts()'));
  assert.ok(container.includes('api.getOptimalPostingTimes()'));
  assert.ok(container.includes('useBackendQuery'));
  assert.ok(container.includes("['scheduler', 'calendar', 'posts']"));
  assert.ok(container.includes("['scheduler', 'calendar', 'optimal-times']"));
  assert.ok(container.includes('enabled: Boolean(workspaceId)'));
});

check('calendar styles are imported and responsive', () => {
  assert.ok(indexCss.includes('./styles/scheduler-calendar.css'));
  assert.ok(css.includes('@media (max-width: 767px)'));
  assert.ok(css.includes('grid-template-columns: repeat(7, minmax(0, 1fr))'));
  assert.ok(css.includes('min-height: 56px'));
  assert.ok(css.includes('prefers-reduced-motion: reduce'));
  assert.ok(css.includes(':focus-visible'));
});

check('today marker is a current-day indicator, not a health signal', () => {
  assert.ok(view.includes('TodayMarker'));
  assert.ok(view.includes('Today · current day marker'));
  assert.ok((view.match(/<TodayMarker/g) || []).length >= 3);
  assert.ok(view.includes('kdo-calendar-today-pulse'));
  assert.ok(css.includes('.kdo-calendar-today-pulse'));
  assert.ok(css.includes('@keyframes kdo-today-pulse'));
  assert.ok(css.includes('background: #22d3ee'));
  assert.ok(!view.includes('LIVE HEALTH'));
  assert.ok(!css.includes('.kdo-calendar-today-pulse {\n  background: #22c55e'));
});

check('calendar does not use green for cadence activity', () => {
  assert.ok(!css.includes('.kdo-calendar-chip.is-content {\n  border-color: rgba(52, 211, 153'));
  assert.ok(css.includes('--kc-emerald') && css.includes('.kdo-calendar-chip.is-published'));
});

check('phase165 is registered as a package script', () => {
  assert.ok(pkg.includes('test:p165'));
});

for (const [name, passed, error] of checks) {
  console.log(`${passed ? 'PASS' : 'FAIL'} ${name}${passed ? '' : ` — ${error}`}`);
}
const failed = checks.filter(([, passed]) => !passed);
if (failed.length) {
  console.error(`P165 SCHEDULER CALENDAR CERTIFICATION: FAIL (${failed.length}/${checks.length})`);
  process.exit(1);
}
console.log(`P165 SCHEDULER CALENDAR CERTIFICATION: PASS (${checks.length} checks)`);
