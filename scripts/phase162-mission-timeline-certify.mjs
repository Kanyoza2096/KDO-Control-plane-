#!/usr/bin/env node
/**
 * Phase 162 — Mission Control hierarchy certification.
 * Exercises the timeline projection with fixtures and asserts that absence is
 * rendered as absence, not as success or fabricated activity.
 */
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MissionTimeline, statusTone, missionSourceTone, parseMissionTimestamp } from '../src/components/mission/MissionTimeline.tsx';
import { DirectorMissionLinkView } from '../src/components/mission/DirectorMissionLinkView.tsx';

const ROOT = resolve(dirname(new URL(import.meta.url).pathname), '..');
const failures = [];
const check = (condition, message) => { if (!condition) failures.push(message); };
const read = (path) => readFileSync(resolve(ROOT, path), 'utf8');

const situation = {
  schema: 'CommandCenterSituation/v2',
  generatedAt: '2026-12-08T00:00:00.000Z',
  workspaceId: 'ws-1',
  state: 'LIVE',
  summary: { sourceCount: 2, successful: 2, failed: 0, criticalFailures: [] },
  sources: {
    events: {
      ok: true, status: 200, state: 'OBSERVED', path: '/api/v1/events', latencyMs: 12, dataClass: 'OBSERVED', authority: 'KCPG', observedAt: '2026-12-08T00:00:00.000Z', evidenceFingerprint: null,
      data: { events: [
        { id: 'evt-old', type: 'mission.started', summary: 'Older mission event', timestamp: '2026-12-07T23:00:00.000Z', status: 'completed' },
        { id: 'evt-new', type: 'mission.verified', summary: 'Newer mission event', timestamp: '2026-12-08T00:00:00.000Z', status: 'verified' },
      ] },
    },
    execution: {
      ok: true, status: 200, state: 'OBSERVED', path: '/api/v1/execution', latencyMs: 18, dataClass: 'OBSERVED', authority: 'KCPG', observedAt: '2026-12-08T00:00:00.000Z', evidenceFingerprint: null,
      data: { transactions: [{ transaction_id: 'txn-1', command_id: 'guardian.scan', phase: 'completed', updated_at: '2026-12-07T23:30:00.000Z' }] },
    },
  },
};
const directorTasks = { tasks: [{ task_id: 'task-1', title: 'Director task without timestamp', status: 'pending' }] };

const html = renderToStaticMarkup(createElement(MissionTimeline, { situation, directorTasks, directorTasksError: null, onInspect: () => {} }));
check(html.includes('What actually happened'), 'timeline heading missing');
check(html.includes('situation 2'), 'situation count missing');
check(html.includes('execution 1'), 'execution count missing');
check(html.includes('director tasks 1'), 'director task count missing');
check(html.includes('Newer mission event'), 'newest event missing');
check(html.includes('Older mission event'), 'older event missing');
check(html.includes('Director task without timestamp'), 'director task missing');
check(html.indexOf('Newer mission event') < html.indexOf('Older mission event'), 'events are not newest-first');
check(html.indexOf('Older mission event') < html.indexOf('Director task without timestamp'), 'unknown-time event must sort last');
check(html.includes('TIME UNKNOWN'), 'unknown timestamp must be labelled');
check(html.includes('Inspect evidence'), 'expandable evidence action missing');

const empty = renderToStaticMarkup(createElement(MissionTimeline, { situation: undefined, directorTasks: null, directorTasksError: 'director unavailable', onInspect: () => {} }));
check(empty.includes('Mission evidence incomplete'), 'empty timeline with a failed feed must state incomplete evidence');
check(empty.includes('Absence is not success'), 'empty timeline must not imply success');
check(empty.includes('Director task feed unavailable'), 'director feed failure must be labelled');

const director = renderToStaticMarkup(createElement(DirectorMissionLinkView, {
  snapshot: { overallPosture: 'healthy', version: '1.2.3', uptimeHours: 1, observedAt: Date.parse('2026-12-08T00:00:00.000Z'), freshnessBudgetMs: 60000, system: { status: 'healthy', conclusion: 'ok', facts: ['3 engines tracked'] }, activity: { status: 'healthy', conclusion: 'ok', facts: [] }, learning: { status: 'healthy', conclusion: 'ok', facts: [] }, capabilities: { status: 'healthy', conclusion: 'ok', facts: [] }, diagnostics: { status: 'unknown', conclusion: 'none', facts: [] }, loading: false, error: null },
  onOpen: () => {},
}));
check(director.includes('Linked conversation'), 'Director link heading missing');
check(director.includes('Open Director'), 'Director link action missing');
check(director.includes('does not duplicate or fabricate transcript'), 'Director link must disclose that it does not fabricate transcript');

const timelineSource = read('src/components/mission/MissionTimeline.tsx');
check(!timelineSource.includes('Math.random'), 'timeline must not fabricate identifiers');
check(!timelineSource.includes('fetch('), 'timeline must not call fetch directly');
const directorSource = read('src/components/mission/DirectorMissionLinkView.tsx');
check(!directorSource.includes('Math.random'), 'Director link must not fabricate posture');
check(!directorSource.includes('fetch('), 'Director link must not call fetch directly');


// Regression A1 — a failed source is not an empty successful source.
const failedSituation = {
  schema: 'CommandCenterSituation/v2',
  generatedAt: '2026-12-08T00:00:00.000Z',
  workspaceId: 'ws-1',
  state: 'DEGRADED',
  summary: { sourceCount: 2, successful: 1, failed: 1, criticalFailures: ['events'] },
  sources: {
    events: { ok: false, status: 503, state: 'FAILED', path: '/api/v1/events', latencyMs: 0, data: null, error: 'events feed unavailable', dataClass: 'UNAVAILABLE', authority: 'KCPG', observedAt: '2026-12-08T00:00:00.000Z', evidenceFingerprint: null },
    execution: { ok: true, status: 200, state: 'OBSERVED', path: '/api/v1/execution', latencyMs: 12, data: { transactions: [] }, dataClass: 'OBSERVED', authority: 'KCPG', observedAt: '2026-12-08T00:00:00.000Z', evidenceFingerprint: null },
  },
};
const failedHtml = renderToStaticMarkup(createElement(MissionTimeline, { situation: failedSituation, directorTasks: { tasks: [] }, directorTasksError: null, onInspect: () => {} }));
check(failedHtml.includes('UNAVAILABLE'), 'failed source must render an UNAVAILABLE posture');
check(failedHtml.includes('EMPTY'), 'successful zero-record source must render an EMPTY posture');
check(failedHtml.includes('Mission evidence incomplete'), 'failed source must not be rendered as a successful empty feed');
check(!failedHtml.includes('No mission events observed'), 'failed source must not use the all-successful empty label');
check(failedHtml.includes('failed feed is not an empty feed'), 'failed feed must be explicitly distinguished from empty');

// Regression A2 — all successful empty sources may say zero records, but not success.
const emptySuccessSituation = {
  ...failedSituation,
  state: 'LIVE',
  summary: { sourceCount: 2, successful: 2, failed: 0, criticalFailures: [] },
  sources: {
    events: { ...failedSituation.sources.events, ok: true, status: 200, state: 'OBSERVED', error: undefined, data: { events: [] }, dataClass: 'OBSERVED' },
    execution: failedSituation.sources.execution,
  },
};
const emptySuccessHtml = renderToStaticMarkup(createElement(MissionTimeline, { situation: emptySuccessSituation, directorTasks: { tasks: [] }, directorTasksError: null, onInspect: () => {} }));
check(emptySuccessHtml.includes('No mission events observed'), 'all-successful empty sources must use the zero-record label');
check(emptySuccessHtml.includes('Absence is not success'), 'zero-record success must still disclose that absence is not success');

// Regression A3 — missing sources stay UNKNOWN, not empty success.
const missingSourceSituation = { ...emptySuccessSituation, sources: { execution: emptySuccessSituation.sources.execution } };
const missingHtml = renderToStaticMarkup(createElement(MissionTimeline, { situation: missingSourceSituation, directorTasks: null, directorTasksError: null, onInspect: () => {} }));
check(missingHtml.includes('UNKNOWN'), 'missing source must render UNKNOWN');
check(missingHtml.includes('did not report an events source'), 'missing source must disclose that it was not reported');

// Regression A4 — invalid non-empty timestamps are TIME UNKNOWN and sort after valid timestamps.
const invalidSituation = {
  ...emptySuccessSituation,
  sources: {
    ...emptySuccessSituation.sources,
    events: {
      ...emptySuccessSituation.sources.events,
      data: { events: [
        { id: 'evt-invalid', type: 'mission.invalid', summary: 'Invalid timestamp event', timestamp: 'not-a-real-date', status: 'completed' },
        { id: 'evt-valid', type: 'mission.valid', summary: 'Valid timestamp event', timestamp: '2026-12-08T00:00:00.000Z', status: 'completed' },
      ] },
    },
  },
};
const invalidHtml = renderToStaticMarkup(createElement(MissionTimeline, { situation: invalidSituation, directorTasks: null, directorTasksError: null, onInspect: () => {} }));
check(invalidHtml.includes('TIME UNKNOWN'), 'invalid timestamp must be labelled TIME UNKNOWN');
check(invalidHtml.includes('invalid timestamp not-a-real-date'), 'invalid timestamp value must be disclosed');
check(!invalidHtml.includes('NaN'), 'invalid timestamp must never reach formatAge');
check(invalidHtml.indexOf('Valid timestamp event') < invalidHtml.indexOf('Invalid timestamp event'), 'invalid timestamp must sort after valid timestamps');
check(parseMissionTimestamp('not-a-real-date') === null, 'invalid timestamp parser must return null');
check(parseMissionTimestamp('') === null, 'empty timestamp parser must return null');
check(parseMissionTimestamp('2026-12-08T00:00:00.000Z') === Date.parse('2026-12-08T00:00:00.000Z'), 'valid timestamp parser must return the parsed instant');

// Regression A5 — exact status token mapping, never substring matching.
for (const negative of ['unhealthy', 'inactive', 'not completed', 'not_completed', 'failed', 'denied', 'blocked']) {
  const tone = statusTone(negative);
  check(tone.includes('rose'), `negative status ${negative} must use the danger tone, got ${tone}`);
  check(!tone.includes('emerald'), `negative status ${negative} must never use the positive tone`);
}
for (const positive of ['healthy', 'active', 'completed', 'verified']) {
  check(statusTone(positive).includes('emerald'), `positive status ${positive} must use the positive tone`);
}
for (const warning of ['pending', 'awaiting approval', 'in progress', 'degraded', 'stale']) {
  check(statusTone(warning).includes('amber'), `warning status ${warning} must use the warning tone`);
}
check(statusTone('mystery-state').includes('slate'), 'unknown status must stay neutral');
check(statusTone(null).includes('slate'), 'missing status must stay neutral');
check(missionSourceTone('UNAVAILABLE').includes('rose'), 'unavailable source tone must be danger');
check(missionSourceTone('UNKNOWN').includes('amber'), 'unknown source tone must be warning');
check(missionSourceTone('EMPTY').includes('slate'), 'empty source tone must be neutral');
check(missionSourceTone('OBSERVED').includes('emerald'), 'observed source tone must be positive');

const dashboard = read('src/pages/Dashboard/index.tsx');
check(dashboard.includes('<MissionTimeline'), 'Mission Control must render the authoritative timeline');
check(dashboard.includes('<DirectorMissionLink'), 'Mission Control must link the Director conversation');
check(dashboard.includes('api.getDirectorTasks()'), 'Director tasks must come from the backend client');
check(dashboard.includes('inspectTimelineEvent'), 'timeline evidence must open the investigation workspace');

if (failures.length) {
  console.error(`FAIL phase162 Mission Control certification (${failures.length} failure(s))`);
  for (const failure of failures) console.error(` - ${failure}`);
  process.exit(1);
}
console.log('PASS phase162 Mission Control certification: timeline ordering, absence states, Director link and evidence actions verified');
