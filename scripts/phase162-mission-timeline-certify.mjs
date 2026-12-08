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
import { MissionTimeline } from '../src/components/mission/MissionTimeline.tsx';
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
check(empty.includes('No mission events reported'), 'empty timeline must state absence');
check(empty.includes('Absence is not success'), 'empty timeline must not imply success');
check(empty.includes('director feed unavailable'), 'director feed failure must be labelled');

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
