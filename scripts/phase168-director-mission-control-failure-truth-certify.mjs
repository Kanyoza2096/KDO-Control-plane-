#!/usr/bin/env node
/**
 * Phase 168 — Director Mission Control failure-truth certification.
 *
 * Verifies that HTTP 401/403 (including trusted workspace identity) is not
 * misreported as a backend outage, that connectivity failures remain distinct,
 * and that retained mission data is visibly stale without fabricated values.
 */
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { classifyApiFailure, sanitizeFailureMessage } from '../src/lib/apiFailure.ts';
import { describeMissionControlRefreshFailure } from '../src/lib/missionControlFailure.ts';
import { MissionControlRefreshNotice } from '../src/components/mission/MissionControlRefreshNotice.tsx';
import { AwaitingTelemetry } from '../src/components/ui/AwaitingTelemetry.tsx';

const ROOT = resolve(dirname(new URL(import.meta.url).pathname), '..');
const read = (path) => readFileSync(resolve(ROOT, path), 'utf8');
const failures = [];
const check = (condition, message) => { if (!condition) failures.push(message); };

const httpError = (status, message, name = 'ApiError') => Object.assign(new Error(message), { status, name });

const trusted403 = httpError(403, 'A trusted workspace identity is required');
const generic403 = httpError(403, 'permission denied for this operation');
const unauthorized401 = httpError(401, 'Unauthorized');
const networkFailure = new TypeError('fetch failed');
const timeoutFailure = Object.assign(new Error('The operation timed out'), { name: 'AbortError' });
const server503 = httpError(503, 'Service Unavailable');
const structured422 = httpError(422, 'Validation failed: objective_id required');

const expectations = [
  ['403 trusted workspace identity', trusted403, 'workspace_identity', false, false, /Workspace identity rejected/, true],
  ['generic 403', generic403, 'forbidden', false, false, /Permission denied/, true],
  ['401', unauthorized401, 'auth', false, false, /Authentication required/, true],
  ['network failure', networkFailure, 'network', true, true, /Backend unreachable/, false],
  ['timeout', timeoutFailure, 'timeout', true, true, /timed out/, false],
  ['5xx', server503, 'server', true, true, /HTTP 503/, true],
  ['other structured error', structured422, 'client', false, false, /HTTP 422/, true],
];

for (const [name, error, category, connectivity, retryable, headline, hasStatus] of expectations) {
  const failure = classifyApiFailure(error);
  check(failure.category === category, `${name}: expected category ${category}, got ${failure.category}`);
  check(failure.connectivity === connectivity, `${name}: connectivity must be ${connectivity}`);
  check(failure.retryable === retryable, `${name}: retryable must be ${retryable}`);
  check(headline.test(failure.headline), `${name}: headline "${failure.headline}" did not match ${headline}`);
  check(hasStatus ? failure.status != null : failure.status === null, `${name}: HTTP status presence was not classified correctly`);
}

const trusted = classifyApiFailure(trusted403);
check(!/backend unreachable/i.test(trusted.headline), 'trusted workspace identity 403 must never be labelled Backend unreachable');
check(/not a backend outage/i.test(trusted.message), 'trusted workspace identity 403 must disclose that it is not an outage');
check(!/workspace identity/i.test(classifyApiFailure(generic403).headline), 'generic 403 must not be misclassified as workspace identity');
check(!classifyApiFailure(unauthorized401).connectivity, '401 is an authentication failure, not a connectivity failure');
check(!classifyApiFailure(structured422).connectivity, 'structured 4xx rejection is not a connectivity failure');
check(classifyApiFailure('A trusted workspace identity is required').category === 'workspace_identity', 'a status-less trusted workspace identity message must remain an authorization failure');
check(classifyApiFailure(httpError(403, 'trusted_workspace_identity_required')).category === 'workspace_identity', 'a structured trusted workspace identity code must be classified as workspace identity');
check(classifyApiFailure('Director summary endpoint is unreachable').category === 'network', 'explicit unreachable messages must remain connectivity failures');

const secretMessage = 'Authorization: Bearer abcdefghijklmnopqrstuvwxyz token=supersecret workspace_id=ws_secret123 https://gateway.test/x?signature=deadbeef 123e4567-e89b-12d3-a456-426614174000 user@example.com';
const redacted = sanitizeFailureMessage(secretMessage);
for (const secret of ['abcdefghijklmnopqrstuvwxyz', 'supersecret', 'ws_secret123', 'deadbeef', '123e4567-e89b-12d3-a456-426614174000', 'user@example.com']) {
  check(!redacted.includes(secret), `sanitizer must redact ${secret}`);
}

const render = (error) => renderToStaticMarkup(createElement(AwaitingTelemetry, {
  error,
  label: 'Mission Control projection unavailable',
}));

const trustedHtml = render(trusted403);
check(!trustedHtml.includes('Backend unreachable'), '403 trusted workspace identity must not render Backend unreachable');
check(trustedHtml.includes('Workspace identity rejected'), '403 trusted workspace identity must render its own headline');
check(trustedHtml.includes('data-failure-category="workspace_identity"'), '403 trusted workspace identity must expose its failure category');
check(trustedHtml.includes('not a backend outage'), '403 trusted workspace identity must disclose the authorization boundary');
check(trustedHtml.includes('A trusted workspace identity is required'), 'the safe backend message must remain visible');

const genericHtml = render(generic403);
check(genericHtml.includes('Permission denied'), 'generic 403 must render permission denied');
check(!genericHtml.includes('Workspace identity rejected'), 'generic 403 must not render the workspace identity category');

const authHtml = render(unauthorized401);
check(authHtml.includes('Authentication required'), '401 must render authentication required');
check(!authHtml.includes('Backend unreachable'), '401 must not render Backend unreachable');

const networkHtml = render(networkFailure);
check(networkHtml.includes('Backend unreachable'), 'network failure must render Backend unreachable');
check(networkHtml.includes('data-failure-connectivity="true"'), 'network failure must be marked as connectivity');

const timeoutHtml = render(timeoutFailure);
check(timeoutHtml.includes('timed out'), 'timeout must render a timeout headline');
check(timeoutHtml.includes('data-failure-connectivity="true"'), 'timeout must be marked as connectivity');

const serverHtml = render(server503);
check(serverHtml.includes('Backend unavailable'), '5xx must render backend unavailable');
check(serverHtml.includes('HTTP 503'), '5xx must preserve the status code');
check(serverHtml.includes('data-failure-connectivity="true"'), '5xx must be marked as connectivity');

const structuredHtml = render(structured422);
check(structuredHtml.includes('Request rejected'), 'other structured errors must render a request-rejected headline');
check(structuredHtml.includes('HTTP 422'), 'other structured errors must preserve the status code');
check(!structuredHtml.includes('Backend unreachable'), 'other structured errors must not be labelled Backend unreachable');

const secretHtml = render(httpError(400, secretMessage));
check(!secretHtml.includes('supersecret'), 'rendered error state must not leak tokens');
check(!secretHtml.includes('abcdefghijklmnopqrstuvwxyz'), 'rendered error state must not leak bearer credentials');
check(!secretHtml.includes('123e4567-e89b-12d3-a456-426614174000'), 'rendered error state must not leak opaque ids');
check(!secretHtml.includes('user@example.com'), 'rendered error state must not leak personal identifiers');

const detailHtml = renderToStaticMarkup(createElement(AwaitingTelemetry, {
  error: trusted403,
  label: 'Mission Control projection unavailable',
  detail: 'The caller-supplied projection boundary remains visible.',
}));
check(detailHtml.includes('The caller-supplied projection boundary remains visible.'), 'classified error state must preserve distinct caller detail');

const staleMissionList = describeMissionControlRefreshFailure({
  error: trusted403,
  missionCount: 3,
  hasProjection: false,
  observedAt: '2026-12-12T12:00:00.000Z',
});
check(staleMissionList?.showStale === true, 'a retained mission list must remain visible as stale');
check(staleMissionList?.retained === 'mission list', 'retained state must identify the mission list');
check(staleMissionList?.badge === 'STALE · WORKSPACE IDENTITY', 'retained mission list must carry the authorization category');
check(staleMissionList?.banner.includes('Observed at 2026-12-12T12:00:00.000Z'), 'retained state must preserve the original observation time');
check(!/backend unreachable/i.test(staleMissionList?.banner ?? ''), 'authorization-only failure must not be labelled a backend outage');
check(/not a backend outage/i.test(staleMissionList?.banner ?? ''), 'authorization-only stale banner must state that it is not an outage');

const staleNoticeHtml = renderToStaticMarkup(createElement(MissionControlRefreshNotice, { view: staleMissionList }));
check(staleNoticeHtml.includes('STALE · WORKSPACE IDENTITY'), 'retained notice must label the workspace identity category');
check(staleNoticeHtml.includes('last successful mission list'), 'retained notice must keep the mission list visible as stale');
check(staleNoticeHtml.includes('Observed at 2026-12-12T12:00:00.000Z'), 'retained notice must show the original observation time');
check(staleNoticeHtml.includes('data-failure-connectivity="false"'), 'retained notice must not claim connectivity failure for authorization');
check(!staleNoticeHtml.includes('Backend unreachable'), 'retained notice must not claim the backend is unreachable for authorization');

const staleProjection = describeMissionControlRefreshFailure({
  error: trusted403,
  missionCount: 3,
  hasProjection: true,
  observedAt: '2026-12-12T12:00:00.000Z',
});
check(staleProjection?.retained === 'projection', 'a retained projection must be identified as the retained artifact');
check(staleProjection?.showStale === true, 'a retained projection must remain visible as stale');

const connectivityStale = describeMissionControlRefreshFailure({
  error: networkFailure,
  missionCount: 1,
  hasProjection: false,
  observedAt: '2026-12-12T12:00:00.000Z',
});
check(connectivityStale?.badge === 'STALE · CONNECTIVITY', 'network failure must be labelled connectivity, not authorization');
check(/backend could not be reached/i.test(connectivityStale?.banner ?? ''), 'network stale banner must state the connectivity boundary');

const connectivityNoticeHtml = renderToStaticMarkup(createElement(MissionControlRefreshNotice, { view: connectivityStale }));
check(connectivityNoticeHtml.includes('STALE · CONNECTIVITY'), 'connectivity notice must label connectivity');
check(connectivityNoticeHtml.includes('data-failure-connectivity="true"'), 'connectivity notice must disclose connectivity failure');

const unavailable = describeMissionControlRefreshFailure({
  error: trusted403,
  missionCount: 0,
  hasProjection: false,
  observedAt: null,
});
check(unavailable?.showStale === false, 'no retained data must not be presented as stale data');
check(unavailable?.badge === 'UNAVAILABLE', 'no retained data must be labelled unavailable');
check(/No last successful mission list is available/.test(unavailable?.banner ?? ''), 'no retained data must not imply a retained mission list');
check(renderToStaticMarkup(createElement(MissionControlRefreshNotice, { view: unavailable })) === '', 'unavailable retained notice must render nothing');

check(describeMissionControlRefreshFailure({ error: null, missionCount: 1, hasProjection: false }) === null, 'successful refresh must not produce a failure view');

const malformedObserved = describeMissionControlRefreshFailure({
  error: trusted403,
  missionCount: 1,
  hasProjection: false,
  observedAt: 'not-a-time token=supersecret',
});
check(!(malformedObserved?.banner ?? '').includes('supersecret'), 'unparseable observation metadata must be sanitized before rendering');

const panel = read('src/pages/Director/MissionControlProjectionPanel.tsx');
const awaiting = read('src/components/ui/AwaitingTelemetry.tsx');
const hook = read('src/hooks/useBackendQuery.ts');

check(panel.includes('describeMissionControlRefreshFailure'), 'panel must use the shared retained-state failure view');
check(panel.includes('MissionControlRefreshNotice'), 'panel must render the retained-state notice component');
check(panel.includes('failureView && <MissionControlRefreshNotice'), 'panel must mount the notice whenever a failure view exists');
check(panel.includes('rows.map((mission)'), 'retained mission rows must remain rendered');
check(panel.includes('missions.isError && !rows.length ?'), 'mission list must only be replaced when no retained rows exist');
check(panel.includes('error={control.error}') && panel.includes('error={missions.error}'), 'panel must pass ApiError objects so status codes are preserved');
check(!panel.includes('error?.message'), 'panel must not discard HTTP status by passing only error messages');
check(panel.includes("hasProjection ? 'NOT RECORDED' : 'UNREADABLE'"), 'missing projection data must be labelled unreadable, not fabricated');
check(!panel.includes('Backend unreachable'), 'panel must not hardcode a backend-unreachable label');
check(!panel.includes('correlationId') && !panel.includes('.body'), 'panel must not render correlation ids or raw response bodies');
check(awaiting.includes('classifyApiFailure'), 'shared telemetry state must classify failures');
check(!awaiting.includes("error ? 'Backend unreachable'"), 'shared telemetry state must not hardcode Backend unreachable');
check(hook.includes('classifyApiFailure(error).retryable'), 'query retry policy must use failure classification');
check(!hook.includes('retry: 1'), 'query retry policy must not retry deterministic failures');

if (failures.length) {
  for (const message of failures) console.error(`FAIL — ${message}`);
  process.exit(1);
}
console.log(`P168 PASS — ${expectations.length} failure categories, retained-state disclosure, sanitizer, and SSR labels verified`);
