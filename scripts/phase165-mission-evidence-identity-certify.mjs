#!/usr/bin/env node
/**
 * Phase 165 — mission evidence identity integrity.
 *
 * Regression coverage for the independent review finding that mission context
 * fabricated fallback IDs (`${kind}-${index}`, `execution-${index}`,
 * `director-task-${index}`) and silently selected the first mission row.
 *
 * A stable render key is now separate from nullable authoritative identifiers.
 * Backend payloads are never mutated and timeline ordering is preserved.
 */
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MissionTimeline } from '../src/components/mission/MissionTimeline.tsx';
import { DirectorMissionContextView } from '../src/components/mission/DirectorMissionContextView.tsx';
import { buildMissionContext, missionEvidenceIdentity } from '../src/lib/missionContext.ts';

const ROOT = resolve(dirname(new URL(import.meta.url).pathname), '..');
const failures = [];
const check = (condition, message) => { if (!condition) failures.push(message); };
const read = (path) => readFileSync(resolve(ROOT, path), 'utf8');

const NOW = Date.parse('2026-12-08T00:00:10.000Z');
const OBSERVED_AT = '2026-12-08T00:00:00.000Z';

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
        { type: 'mission.started', summary: 'No id event', timestamp: '2026-12-07T23:00:00.000Z', status: 'completed' },
        { id: 'evt-real', type: 'mission.verified', summary: 'Real id event', timestamp: OBSERVED_AT, status: 'verified' },
        { type: 'mission.unknown_time', summary: 'No time event', status: 'pending' },
      ] },
    },
    execution: {
      ok: true, status: 200, state: 'OBSERVED', path: '/api/v1/execution', latencyMs: 18, dataClass: 'OBSERVED', authority: 'KCPG', observedAt: OBSERVED_AT, evidenceFingerprint: null,
      data: { transactions: [
        { command_id: 'guardian.scan', phase: 'completed', updated_at: '2026-12-07T23:30:00.000Z' },
        { transaction_id: 'txn-real', command_id: 'guardian.scan', phase: 'completed', updated_at: '2026-12-07T23:45:00.000Z' },
      ] },
    },
  },
};
const directorTasks = { tasks: [
  { title: 'Director task without id', status: 'pending' },
  { task_id: 'task-real', title: 'Director task with id', status: 'pending' },
] };
const missions = { missions: [{ mission_id: 'mission-1', status: 'executing', phase: 'planning', plan_id: 'plan-1', version: 3 }] };

const situationBefore = JSON.stringify(situation);
const directorBefore = JSON.stringify(directorTasks);
const missionsBefore = JSON.stringify(missions);

const context = buildMissionContext({ situation, directorTasks, missions, missionGraph: null, now: NOW });

check(JSON.stringify(situation) === situationBefore, 'the situation payload must not be mutated');
check(JSON.stringify(directorTasks) === directorBefore, 'the Director task payload must not be mutated');
check(JSON.stringify(missions) === missionsBefore, 'the mission payload must not be mutated');

const byTitle = (title) => context.events.find((event) => event.title === title);

const noIdEvent = byTitle('No id event');
const realIdEvent = byTitle('Real id event');
const noTimeEvent = byTitle('No time event');
const noIdTransaction = context.events.find((event) => event.origin === 'EXECUTION' && event.id === null);
const realTransaction = context.events.find((event) => event.origin === 'EXECUTION' && event.id === 'txn-real');
const noIdTask = byTitle('Director task without id');
const realTask = byTitle('Director task with id');

check(Boolean(noIdEvent && realIdEvent && noTimeEvent && noIdTransaction && realTransaction && noIdTask && realTask), 'fixture events are missing');

check(noIdEvent.id === null, 'an event without a backend id must have a null authoritative id');
check(noTimeEvent.id === null, 'an event without a backend id must never receive a generated id');
check(noIdTask.id === null, 'a Director task without a backend id must have a null authoritative id');
check(noIdTransaction.id === null, 'an execution row without a backend transaction id must have a null authoritative id');
check(realIdEvent.id === 'evt-real', 'a backend-supplied event id must be preserved');
check(realTransaction.id === 'txn-real', 'a backend-supplied transaction id must be preserved');
check(realTask.id === 'task-real', 'a backend-supplied task id must be preserved');

for (const event of context.events) {
  check(typeof event.renderKey === 'string' && event.renderKey.length > 0, 'every event must have a non-empty render key');
  if (event.id !== null) {
    check(!/^(EVENT|execution|director-task)-/i.test(event.id), `authoritative id ${event.id} must not be a generated placeholder`);
  }
}
check(new Set(context.events.map((event) => event.renderKey)).size === context.events.length, 'render keys must be unique within a snapshot');

// Investigation identity must only contain backend-supplied identifiers.
const missingIdentity = missionEvidenceIdentity(noIdEvent);
check(missingIdentity.id === null, 'a missing-id event must not expose an investigation id');
check(missingIdentity.eventId === null, 'a missing-id event must not expose an event id');
check(missionEvidenceIdentity(realIdEvent).eventId === 'evt-real', 'a real event id must reach the event identity field');
check(missionEvidenceIdentity(noIdTransaction).transactionId === null, 'an execution row without a transaction id must not expose one');
check(missionEvidenceIdentity(realTransaction).transactionId === 'txn-real', 'a real transaction id must reach the transaction identity field');
check(missionEvidenceIdentity(realIdEvent).id === 'evt-real', 'a real event id must reach the subject identity');
check(missionEvidenceIdentity(noIdTask).id === null, 'a task without an id must not expose a subject identity');

// Ordering is preserved: newest first, unknown time last.
const order = context.events.map((event) => event.title);
check(order.indexOf('Real id event') < order.indexOf('No id event'), 'valid timestamps must remain newest-first');
check(order.indexOf('No id event') < order.indexOf('No time event'), 'unknown timestamps must remain last');

// Identity is only asserted from a single row or an explicit current marker.
const identityOf = (missionPayload) => buildMissionContext({ missions: missionPayload, now: NOW }).identity;
const single = identityOf({ missions: [{ mission_id: 'mission-1' }] });
check(single.missionId === 'mission-1' && single.selectionRequired === false, 'a single mission may be projected without ambiguity');

const ambiguous = identityOf({ missions: [{ mission_id: 'm1' }, { mission_id: 'm2' }] });
check(ambiguous.missionId === null, 'multiple missions without a current marker must not silently select the first row');
check(ambiguous.selectionRequired === true, 'multiple missions without a current marker must require selection');
check(ambiguous.missionCount === 2, 'ambiguous mission count must be reported');
check(ambiguous.detail.includes('MISSION SELECTION REQUIRED'), 'ambiguous mission identity must be labelled MISSION SELECTION REQUIRED');

const marked = identityOf({ missions: [{ mission_id: 'm1' }, { mission_id: 'm2', current: true }] });
check(marked.missionId === 'm2', 'an explicit current marker must select that mission');
check(marked.selectionRequired === false, 'an explicit current marker resolves selection');

const doubleMarked = identityOf({ missions: [{ mission_id: 'm1', current: true }, { mission_id: 'm2', current: true }] });
check(doubleMarked.missionId === null && doubleMarked.selectionRequired === true, 'multiple current markers are ambiguous and must not select a row');

const empty = identityOf({ missions: [] });
check(empty.missionId === null && empty.missionCount === 0, 'an empty mission index must assert no identity');
check(empty.detail.includes('zero missions'), 'an empty mission index must be disclosed as zero missions');
check(identityOf(undefined).missionCount === null, 'an unobserved mission index must not report a zero count');

// Rendering: placeholders are never shown as IDs; ambiguity is explicit.
const timelineHtml = renderToStaticMarkup(createElement(MissionTimeline, { context, onInspect: () => {} }));
check(timelineHtml.includes('ID NOT SUPPLIED'), 'missing authoritative IDs must render ID NOT SUPPLIED');
check(!timelineHtml.includes('id execution-0'), 'generated execution placeholders must never be rendered as ids');
check(!timelineHtml.includes('id EVENT-0'), 'generated event placeholders must never be rendered as ids');
check(!timelineHtml.includes('id director-task-0'), 'generated task placeholders must never be rendered as ids');
check(timelineHtml.includes('MISSION mission-1'), 'a single mission must still be shown');

const ambiguousContext = buildMissionContext({ situation, directorTasks, missions: { missions: [{ mission_id: 'm1' }, { mission_id: 'm2' }] }, missionGraph: null, now: NOW });
const ambiguousHtml = renderToStaticMarkup(createElement(MissionTimeline, { context: ambiguousContext, onInspect: () => {} }));
check(ambiguousHtml.includes('MISSION SELECTION REQUIRED'), 'ambiguous mission identity must render MISSION SELECTION REQUIRED');
check(!ambiguousHtml.includes('MISSION m1'), 'ambiguous mission identity must not render the first row as current');

const directorHtml = renderToStaticMarkup(createElement(DirectorMissionContextView, { context: ambiguousContext, onOpenDirector: () => {} }));
check(directorHtml.includes('MISSION SELECTION REQUIRED'), 'the Director context must also disclose ambiguous mission identity');

// Consumers must use the separated identity, not a generated placeholder.
const dashboard = read('src/pages/Dashboard/index.tsx');
check(dashboard.includes('missionEvidenceIdentity(event)'), 'Dashboard inspection must use the authoritative identity helper');
check(!dashboard.includes('id: event.id'), 'Dashboard must not pass a timeline event id directly as an investigation id');
check(!dashboard.includes("event.type ?? 'event'"), 'Dashboard must not fabricate an investigation id from the event type');
const timelineSource = read('src/components/mission/MissionTimeline.tsx');
check(timelineSource.includes('event.renderKey'), 'the timeline must key rendering from the non-authoritative render key');

if (failures.length) {
  console.error(`FAIL phase165 mission evidence identity certification (${failures.length} failure(s))`);
  for (const failure of failures) console.error(` - ${failure}`);
  process.exit(1);
}
console.log(`PASS phase165 mission evidence identity certification: nullable authoritative IDs, stable render keys, immutable payloads, preserved ordering and explicit mission selection verified (${context.events.length} events)`);
