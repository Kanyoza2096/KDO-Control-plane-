#!/usr/bin/env node
/**
 * Phase 167 — Scheduler composer and preview certification.
 *
 * The composer is a read-only preview over the observed cadence. It must not
 * create, admit or execute a schedule. Actual scheduling remains unavailable
 * until KCPG advertises a governed scheduling command.
 */
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ScheduleComposer } from '../src/components/scheduler/ScheduleComposer.tsx';
import {
  buildCadenceEvents,
  buildICS,
  eventStatusLabel,
  eventTone,
  todayKeyInTimeZone,
} from '../src/lib/schedulerCalendar.ts';
import {
  buildSchedulePreview,
  evaluateScheduleCommandGate,
} from '../src/lib/scheduleComposer.ts';

const ROOT = resolve(dirname(new URL(import.meta.url).pathname), '..');
const failures = [];
let checks = 0;
const check = (condition, message) => { checks += 1; if (!condition) failures.push(message); };
const read = (path) => readFileSync(resolve(ROOT, path), 'utf8');

const brand = {
  brand_id: 'brand-1',
  brand_name: 'Brand One',
  timezone: 'Europe/London',
  content_hours: [9],
  news_hours: [12],
  max_posts_per_day: 2,
  posts_today: 0,
};
const commandGate = evaluateScheduleCommandGate([]);

const valid = buildSchedulePreview(
  { brand, dateKey: '2026-12-24', time: '09:00', kind: 'content', displayTimeZone: 'UTC' },
  [],
  [],
  commandGate,
);
check(valid.state === 'VALID', 'a valid London winter slot must be VALID');
check(valid.instant?.toISOString() === '2026-12-24T09:00:00.000Z', 'London winter 09:00 must resolve to 09:00 UTC');
check(valid.event?.kind === 'preview', 'preview event kind must be preview');
check(valid.event?.status === 'PREVIEW', 'preview event status must be PREVIEW');
check(valid.event?.provenance === 'PREVIEW_ONLY', 'preview event provenance must be PREVIEW_ONLY');
check(eventTone(valid.event) === 'preview', 'preview event tone must be preview');
check(eventStatusLabel(valid.event) === 'PREVIEW · NOT SCHEDULED', 'preview event label must say NOT SCHEDULED');

const dstGap = buildSchedulePreview(
  { brand, dateKey: '2026-03-29', time: '01:30', kind: 'content', displayTimeZone: 'UTC' },
  [],
  [],
  commandGate,
);
check(dstGap.state === 'INVALID', 'DST spring-forward gap must be INVALID');
check(dstGap.blockers.some((item) => item.code === 'NONEXISTENT_LOCAL_TIME'), 'DST gap must disclose NONEXISTENT_LOCAL_TIME');
check(dstGap.event == null, 'DST gap must not produce a preview event');

const dstRepeat = buildSchedulePreview(
  { brand, dateKey: '2026-10-25', time: '01:30', kind: 'content', displayTimeZone: 'UTC' },
  [],
  [],
  commandGate,
);
check(dstRepeat.state === 'VALID', 'DST fall-back repeated time remains a valid instant');
check(dstRepeat.warnings.some((item) => item.code === 'AMBIGUOUS_LOCAL_TIME'), 'DST fall-back must disclose AMBIGUOUS_LOCAL_TIME');
check(dstRepeat.instant?.toISOString() === '2026-10-25T00:30:00.000Z', 'DST fall-back must resolve to the earlier occurrence');

const missingZone = buildSchedulePreview(
  { brand: { ...brand, timezone: '' }, dateKey: '2026-12-24', time: '09:00', kind: 'content', displayTimeZone: 'UTC' },
  [],
  [],
  commandGate,
);
check(missingZone.state === 'INVALID', 'missing timezone must be INVALID');
check(missingZone.blockers.some((item) => item.code === 'TIMEZONE_UNKNOWN'), 'missing timezone must disclose TIMEZONE_UNKNOWN');

const missingBrand = buildSchedulePreview(
  { brand: null, dateKey: '2026-12-24', time: '09:00', kind: 'content', displayTimeZone: 'UTC' },
  [],
  [],
  commandGate,
);
check(missingBrand.state === 'INVALID', 'missing brand must be INVALID');
check(missingBrand.blockers.some((item) => item.code === 'BRAND_REQUIRED'), 'missing brand must disclose BRAND_REQUIRED');

const cadence = buildCadenceEvents([brand], ['2026-12-24'], 'UTC');
const conflict = buildSchedulePreview(
  { brand, dateKey: '2026-12-24', time: '09:00', kind: 'content', displayTimeZone: 'UTC' },
  cadence,
  [],
  commandGate,
);
check(conflict.warnings.some((item) => item.code === 'EXISTING_CADENCE_SLOT'), 'same-brand cadence conflict must be disclosed');
const noConflict = buildSchedulePreview(
  { brand, dateKey: '2026-12-24', time: '10:00', kind: 'content', displayTimeZone: 'UTC' },
  cadence,
  [],
  commandGate,
);
check(!noConflict.warnings.some((item) => item.code === 'EXISTING_CADENCE_SLOT'), 'a different time on the same day must not be reported as a slot conflict');

const today = todayKeyInTimeZone('Europe/London');
const capReached = buildSchedulePreview(
  { brand: { ...brand, posts_today: 2 }, dateKey: today, time: '09:00', kind: 'content', displayTimeZone: 'UTC' },
  [],
  [],
  commandGate,
);
check(capReached.warnings.some((item) => item.code === 'BRAND_CAP_REACHED'), 'current-day cap must be disclosed when reached');

check(commandGate.state === 'UNAVAILABLE', 'the canonical command registry must not advertise a scheduling command');
check(commandGate.requiredContract.length >= 4, 'the unavailable gate must state the required contract');
const advertised = evaluateScheduleCommandGate([{ id: 'posts.schedule' }]);
check(advertised.state === 'ADVERTISED', 'a future advertised scheduling command must be detected');
check(advertised.advertisedCommand === 'posts.schedule', 'the advertised command id must be retained');

const html = renderToStaticMarkup(createElement(ScheduleComposer, {
  brands: [brand],
  scheduleState: 'OBSERVED',
  scheduleObservedAt: Date.parse('2026-12-08T00:00:00.000Z'),
  optimalWindows: [],
  optimalState: 'EMPTY',
  optimalObservedAt: null,
  onPreviewChange: () => {},
  onClose: () => {},
  displayTimeZone: 'UTC',
}));
check(html.includes('Preview a schedule slot'), 'composer heading missing');
check(html.includes('UNDERSTAND') && html.includes('PREVIEW') && html.includes('ADMIT') && html.includes('EXECUTE') && html.includes('VERIFY'), 'lifecycle steps missing');
check(html.includes('Scheduling contract unavailable'), 'unavailable command gate missing');
check(html.includes('Request scheduling'), 'request scheduling control missing');
check(html.includes('No schedule is created, changed, admitted or executed'), 'read-only boundary missing');
check(html.includes('No direct PUT /schedule mutation is used'), 'direct mutation boundary missing');
check(html.includes('PREVIEW') && html.includes('NOT SCHEDULED'), 'preview labelling missing');

const source = read('src/components/scheduler/ScheduleComposer.tsx');
check(!source.includes('runGovernedCommand'), 'composer must not call runGovernedCommand');
check(!source.includes('dispatchGovernedCommand'), 'composer must not call dispatchGovernedCommand');
check(!source.includes('fetch('), 'composer must not call fetch directly');
check(!source.includes("method: 'PUT'"), 'composer must not issue a PUT');
check(!source.includes('api.updateSchedule'), 'composer must not call a schedule mutation API');
check(source.includes('evaluateScheduleCommandGate(advertisedCommands)'), 'composer must evaluate the advertised command list');
const panel = read('src/components/scheduler/ScheduleComposerPanel.tsx');
check(panel.includes('CONTROL_COMMANDS'), 'composer container must use the canonical command registry');
check(panel.includes('advertisedCommands={CONTROL_COMMANDS}'), 'composer container must pass the canonical registry to the preview');

const page = read('src/pages/Scheduler/index.tsx');
check(page.includes('ScheduleComposerPanel'), 'Scheduler page must render the composer');
check(page.includes('previewEvents={previewEvent ? [previewEvent] : []}'), 'Scheduler page must pass preview events to the calendar');
check(page.includes('Preview schedule'), 'Scheduler page must expose the preview action');

const calendarView = read('src/components/scheduler/SchedulerCalendarView.tsx');
check(calendarView.includes('previewEvents'), 'calendar view must accept preview events');
check(calendarView.includes('PREVIEW · NOT SCHEDULED'), 'calendar view must label preview events');
check(calendarView.includes('Preview · not scheduled'), 'day detail must label preview events');

const previewIcs = buildICS([valid.event], {
  calendarName: 'Preview only',
  displayTimeZone: 'UTC',
  now: new Date('2026-12-08T00:00:00.000Z'),
});
check(!previewIcs.includes('BEGIN:VEVENT'), 'ICS must not export a preview candidate as an event');
const cadenceIcs = buildICS(cadence, {
  calendarName: 'Cadence',
  displayTimeZone: 'UTC',
  now: new Date('2026-12-08T00:00:00.000Z'),
});
check(cadenceIcs.includes('BEGIN:VEVENT'), 'ICS must still export a real cadence projection');

const pkg = JSON.parse(read('package.json'));
check(typeof pkg.scripts?.['test:p167'] === 'string', 'phase167 must be registered as a package script');

if (failures.length) {
  console.error('P167 SCHEDULE COMPOSER CERTIFICATION: FAIL');
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}
console.log(`P167 SCHEDULE COMPOSER CERTIFICATION: PASS (${checks} checks)`);
