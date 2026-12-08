#!/usr/bin/env node
/**
 * Phase 162 — Mission Control hierarchy and shared mission-context certification.
 * Exercises the timeline and Director context projections with fixtures and
 * asserts that loading, empty, unavailable, error, stale and unknown are
 * distinct, and that the Director transcript is not fabricated.
 */
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MissionTimeline, parseMissionTimestamp, statusTone, missionSourceTone } from '../src/components/mission/MissionTimeline.tsx';
import { DirectorMissionContextView } from '../src/components/mission/DirectorMissionContextView.tsx';
import { buildMissionContext } from '../src/lib/missionContext.ts';

const ROOT = resolve(dirname(new URL(import.meta.url).pathname), '..');
const failures = [];
const check = (condition, message) => { if (!condition) failures.push(message); };
const read = (path) => readFileSync(resolve(ROOT, path), 'utf8');

const NOW = Date.parse('2026-12-08T00:00:10.000Z');
const OBSERVED_AT = '2026-12-08T00:00:00.000Z';
const STALE_AT = '2026-12-07T23:00:00.000Z';

const situation = {
  schema: 'CommandCenterSituation/v2',
  generatedAt: OBSERVED_AT,
  workspaceId: 'ws-1',
  state: 'LIVE',
  summary: { sourceCount: 2, successful: 2, failed: 0, criticalFailures: [] },
  sources: {
    events: {
      ok: true, status: 200, state: 'OBSERVED', path: '/api/v1/events', latencyMs: 12, dataClass: 'OBSERVED', authority: 'KCPG', observedAt: OBSERVED_AT, evidenceFingerprint: null,
      data: { events: [
        { id: 'evt-old', type: 'mission.started', summary: 'Older mission event', timestamp: '2026-12-07T23:00:00.000Z', status: 'completed' },
        { id: 'evt-new', type: 'mission.verified', summary: 'Newer mission event', timestamp: OBSERVED_AT, status: 'verified' },
      ] },
    },
    execution: {
      ok: true, status: 200, state: 'OBSERVED', path: '/api/v1/execution', latencyMs: 18, dataClass: 'OBSERVED', authority: 'KCPG', observedAt: OBSERVED_AT, evidenceFingerprint: null,
      data: { transactions: [{ transaction_id: 'txn-1', command_id: 'guardian.scan', phase: 'completed', updated_at: '2026-12-07T23:30:00.000Z' }] },
    },
  },
};
const directorTasks = { tasks: [{ task_id: 'task-1', title: 'Director task without timestamp', status: 'pending' }] };
const missions = { missions: [{ mission_id: 'mission-1', status: 'executing', phase: 'planning', plan_id: 'plan-1', version: 3 }] };
const missionGraph = {
  version: 7,
  storage_scope: 'workspace',
  nodes: [
    { task_id: 'task-1', description: 'Plan mission', status: 'completed', capability: 'planning' },
    { task_id: 'task-2', description: 'Execute mission', status: 'executing', capability: 'execution' },
  ],
  edges: [{ prerequisite: 'task-1', dependent: 'task-2', resolved: true }, { prerequisite: 'task-0', dependent: 'task-2', resolved: false }],
};

const context = buildMissionContext({
  situation,
  directorTasks,
  missions,
  missionGraph,
  now: NOW,
});
const html = renderToStaticMarkup(createElement(MissionTimeline, { context, onInspect: () => {} }));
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
check(html.includes('MISSION mission-1'), 'shared mission identity must be shown');
check(html.includes('executing'), 'mission status must be shown');
check(html.includes('phase planning'), 'mission phase must be shown');
check(html.includes('GET /director/missions'), 'mission identity provenance must be shown');
check(html.includes('green is reserved for verified outcomes'), 'timeline must disclose the green semantics');

const emptyContext = buildMissionContext({ situation: undefined, directorTasks: null, missions: null, missionGraph: null, now: NOW });
const emptyHtml = renderToStaticMarkup(createElement(MissionTimeline, { context: emptyContext, onInspect: () => {} }));
check(emptyHtml.includes('Mission evidence incomplete'), 'empty timeline with failed/unreported feeds must state incomplete evidence');
check(emptyHtml.includes('Absence is not success'), 'empty timeline must not imply success');
check(!emptyHtml.includes('No mission events observed'), 'unreported feeds must not be rendered as a successful empty feed');

const loadingContext = buildMissionContext({
  situationLoading: true,
  directorTasksLoading: true,
  missionsLoading: true,
  missionGraphLoading: true,
  now: NOW,
});
const loadingHtml = renderToStaticMarkup(createElement(MissionTimeline, { context: loadingContext, onInspect: () => {} }));
check(loadingHtml.includes('Loading authoritative mission evidence'), 'loading timeline must render a loading state');
check(loadingHtml.includes('LOADING'), 'loading sources must be labelled LOADING');
check(loadingHtml.includes('event count pending'), 'loading must not present a settled event count');
check(!loadingHtml.includes('0 observed event(s)'), 'loading must never render a zero event count');
check(!loadingHtml.includes('No mission events observed'), 'loading must never render as an empty feed');
check(!loadingHtml.includes('Mission evidence incomplete'), 'all-loading is not the same as incomplete evidence');

const failedSituation = {
  ...situation,
  state: 'DEGRADED',
  summary: { sourceCount: 2, successful: 1, failed: 1, criticalFailures: ['events'] },
  sources: {
    events: { ok: false, status: 503, state: 'FAILED', path: '/api/v1/events', latencyMs: 0, data: null, error: 'events feed unavailable', dataClass: 'UNAVAILABLE', authority: 'KCPG', observedAt: OBSERVED_AT, evidenceFingerprint: null },
    execution: { ...situation.sources.execution, data: { transactions: [] } },
  },
};
const failedContext = buildMissionContext({ situation: failedSituation, directorTasks: { tasks: [] }, missions: { missions: [] }, missionGraph: { nodes: [], edges: [] }, now: NOW });
const failedHtml = renderToStaticMarkup(createElement(MissionTimeline, { context: failedContext, onInspect: () => {} }));
check(failedHtml.includes('UNAVAILABLE') || failedHtml.includes('ERROR'), 'failed source must render an unavailable/error posture');
check(failedHtml.includes('EMPTY'), 'successful zero-record source must render an EMPTY posture');
check(failedHtml.includes('Mission evidence incomplete'), 'failed source must not be rendered as a successful empty feed');
check(!failedHtml.includes('No mission events observed'), 'failed source must not use the all-successful empty label');
check(failedHtml.includes('failed feed is not an empty feed'), 'failed feed must be explicitly distinguished from empty');

const errorContext = buildMissionContext({ situation, directorTasks: null, directorTasksError: 'director unavailable', missions, missionGraph, now: NOW });
const errorHtml = renderToStaticMarkup(createElement(MissionTimeline, { context: errorContext, onInspect: () => {} }));
check(errorHtml.includes('ERROR'), 'a failed Director feed must render an ERROR posture');
check(errorHtml.includes('Director task feed unavailable'), 'Director feed failure must be labelled');

const staleSituation = {
  ...situation,
  generatedAt: STALE_AT,
  sources: {
    events: { ...situation.sources.events, observedAt: STALE_AT },
    execution: { ...situation.sources.execution, observedAt: STALE_AT },
  },
};
const staleContext = buildMissionContext({ situation: staleSituation, directorTasks: { tasks: [], observed_at: STALE_AT }, missions: { missions: [] }, missionGraph: { nodes: [], edges: [], observed_at: STALE_AT }, now: NOW });
const staleHtml = renderToStaticMarkup(createElement(MissionTimeline, { context: staleContext, onInspect: () => {} }));
check(staleHtml.includes('STALE'), 'stale observations must render a STALE posture');
check(staleHtml.includes('not current'), 'stale observations must disclose that they are not current');
check(staleContext.timelineSources.every((source) => source.state === 'STALE'), 'all stale timeline sources must be STALE');

const invalidSituation = {
  ...situation,
  sources: {
    ...situation.sources,
    events: {
      ...situation.sources.events,
      data: { events: [
        { id: 'evt-invalid', type: 'mission.invalid', summary: 'Invalid timestamp event', timestamp: 'not-a-real-date', status: 'completed' },
        { id: 'evt-valid', type: 'mission.valid', summary: 'Valid timestamp event', timestamp: OBSERVED_AT, status: 'completed' },
      ] },
    },
  },
};
const invalidContext = buildMissionContext({ situation: invalidSituation, directorTasks: null, missions, missionGraph, now: NOW });
const invalidHtml = renderToStaticMarkup(createElement(MissionTimeline, { context: invalidContext, onInspect: () => {} }));
check(invalidHtml.includes('TIME UNKNOWN'), 'invalid timestamp must be labelled TIME UNKNOWN');
check(invalidHtml.includes('invalid timestamp not-a-real-date'), 'invalid timestamp value must be disclosed');
check(!invalidHtml.includes('NaN'), 'invalid timestamp must never reach formatAge');
check(invalidHtml.indexOf('Valid timestamp event') < invalidHtml.indexOf('Invalid timestamp event'), 'invalid timestamp must sort after valid timestamps');
check(parseMissionTimestamp('not-a-real-date') === null, 'invalid timestamp parser must return null');
check(parseMissionTimestamp('') === null, 'empty timestamp parser must return null');
check(parseMissionTimestamp(OBSERVED_AT) === Date.parse(OBSERVED_AT), 'valid timestamp parser must return the parsed instant');

// Exact status token mapping, never substring matching.
for (const negative of ['unhealthy', 'inactive', 'not completed', 'not_completed', 'failed', 'denied', 'blocked']) {
  const tone = statusTone(negative);
  check(tone.includes('rose'), `negative status ${negative} must use the danger tone, got ${tone}`);
  check(!tone.includes('emerald'), `negative status ${negative} must never use the positive tone`);
}
for (const positive of ['healthy', 'verified']) {
  check(statusTone(positive).includes('emerald'), `verified positive status ${positive} must use the positive tone`);
}
for (const activity of ['active', 'completed', 'succeeded', 'resolved']) {
  check(statusTone(activity).includes('cyan'), `completed/active status ${activity} must use the activity tone, not verified green`);
  check(!statusTone(activity).includes('emerald'), `completed/active status ${activity} must not use the verified-green tone`);
}
for (const warning of ['pending', 'awaiting approval', 'in progress', 'running', 'degraded', 'stale']) {
  check(statusTone(warning).includes('amber'), `warning status ${warning} must use the warning tone`);
}
check(statusTone('mystery-state').includes('slate'), 'unknown status must stay neutral');
check(statusTone(null).includes('slate'), 'missing status must stay neutral');
check(missionSourceTone('OBSERVED').includes('cyan'), 'OBSERVED is an observation, not health; it must not be green');
check(!missionSourceTone('OBSERVED').includes('emerald'), 'OBSERVED must never use the verified-green tone');
check(missionSourceTone('EMPTY').includes('slate'), 'empty source tone must be neutral');
check(missionSourceTone('LOADING').includes('cyan'), 'loading source tone must be cyan');
check(missionSourceTone('STALE').includes('amber'), 'stale source tone must be caution amber');
check(missionSourceTone('UNAVAILABLE').includes('rose'), 'unavailable source tone must be danger');
check(missionSourceTone('ERROR').includes('rose'), 'error source tone must be danger');
check(missionSourceTone('UNKNOWN').includes('slate'), 'unknown source tone must be neutral grey');

// Shared mission context and Director projection.
const directorHtml = renderToStaticMarkup(createElement(DirectorMissionContextView, { context, onOpenDirector: () => {} }));
check(directorHtml.includes('Mission context'), 'Director mission context heading missing');
check(directorHtml.includes('mission-1'), 'Director mission context must show the shared mission id');
check(directorHtml.includes('Organism / mission graph'), 'Director mission context must show the shared mission graph');
check(directorHtml.includes('2 nodes'), 'Director mission context must show graph node count');
check(directorHtml.includes('2 edges'), 'Director mission context must show graph edge count');
check(directorHtml.includes('1 unresolved'), 'Director mission context must show unresolved edges');
check(directorHtml.includes('Conversation transcript'), 'Director mission context must show the conversation contract');
check(directorHtml.includes('UNAVAILABLE'), 'the missing conversation transcript must be marked UNAVAILABLE');
check(directorHtml.includes('GET /director/conversations/{conversation_id}/messages'), 'the exact missing conversation contract must be documented');
check(directorHtml.includes('no fabricated transcript'), 'the Director context must disclose that no transcript is fabricated');
check(directorHtml.includes('Open Director'), 'the Director link action must remain available');
check(context.conversation.state === 'UNAVAILABLE', 'conversation contract state must be UNAVAILABLE');
check(context.graph.nodes.length === 2 && context.graph.edges.length === 2, 'shared graph projection must preserve node/edge counts');
check(context.identity.missionId === 'mission-1', 'shared identity must come from the authoritative mission index');

const timelineSource = read('src/components/mission/MissionTimeline.tsx');
check(!timelineSource.includes('Math.random'), 'timeline must not fabricate identifiers');
check(!timelineSource.includes('fetch('), 'timeline must not call fetch directly');
const directorSource = read('src/components/mission/DirectorMissionContextView.tsx');
check(!directorSource.includes('Math.random'), 'Director context must not fabricate posture');
check(!directorSource.includes('fetch('), 'Director context must not call fetch directly');
const contextSource = read('src/lib/missionContext.ts');
check(!contextSource.includes('Math.random'), 'mission context must not fabricate identifiers');
check(!contextSource.includes('fetch('), 'mission context must not call fetch directly');

const dashboard = read('src/pages/Dashboard/index.tsx');
check(dashboard.includes('<MissionTimeline'), 'Mission Control must render the authoritative timeline');
check(dashboard.includes('<DirectorMissionContextView'), 'Mission Control must render the shared Director mission context');
check(dashboard.includes('buildMissionContext'), 'Mission Control must build one shared mission context');
check(dashboard.includes('api.getDirectorTasks()'), 'Director tasks must come from the backend client');
check(dashboard.includes('api.getDirectorMissions'), 'mission identity must come from the authoritative mission index');
check(dashboard.includes('api.getDirectorMissionGraph'), 'mission graph must come from the authoritative graph endpoint');
check(dashboard.includes('inspectTimelineEvent'), 'timeline evidence must open the investigation workspace');
check(!dashboard.includes('DirectorMissionLink'), 'Mission Control must not keep a second Director-only mission state');

if (failures.length) {
  console.error(`FAIL phase162 Mission Control certification (${failures.length} failure(s))`);
  for (const failure of failures) console.error(` - ${failure}`);
  process.exit(1);
}
console.log('PASS phase162 Mission Control certification: LOADING/EMPTY/STALE/UNAVAILABLE/ERROR/UNKNOWN states, shared mission context, Director contract and evidence actions verified');
