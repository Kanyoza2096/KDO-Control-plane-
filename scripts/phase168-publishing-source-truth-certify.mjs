#!/usr/bin/env node
/**
 * Phase 168 — publishing core source truth certification.
 * Exercises explicit source-state derivation and verifies that Content Engine,
 * Content Quality and Predictions keep independent sources, never substitute
 * one endpoint for another, and retain stale snapshots without clearing them.
 */
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import {
  deriveSourceState,
  formatObservedAt,
  parseObservedAt,
  readCollection,
  sourceStateTone,
} from '../src/lib/sourceState.ts';

const ROOT = resolve(dirname(new URL(import.meta.url).pathname), '..');
const failures = [];
let passed = 0;
const check = (condition, message) => { if (condition) passed += 1; else failures.push(message); };
const read = (path) => readFileSync(resolve(ROOT, path), 'utf8');

check(deriveSourceState({ enabled: false, isLoading: false, isError: false, hasData: false }) === 'UNAVAILABLE', 'disabled source must be UNAVAILABLE');
check(deriveSourceState({ enabled: true, isLoading: true, isError: false, hasData: false }) === 'LOADING', 'loading without data must be LOADING');
check(deriveSourceState({ enabled: true, isLoading: false, isError: true, hasData: false }) === 'ERROR', 'failed source without data must be ERROR');
check(deriveSourceState({ enabled: true, isLoading: false, isError: true, hasData: true, count: 2 }) === 'STALE', 'failed refresh with retained data must be STALE');
check(deriveSourceState({ enabled: true, isLoading: false, isError: false, hasData: true, count: 0 }) === 'EMPTY', 'confirmed empty collection must be EMPTY');
check(deriveSourceState({ enabled: true, isLoading: false, isError: false, hasData: true, count: 3 }) === 'OBSERVED', 'observed collection must be OBSERVED');
check(deriveSourceState({ enabled: true, isLoading: false, isError: false, hasData: true, shapeValid: false }) === 'ERROR', 'unrecognized payload shape must be ERROR');
check(deriveSourceState({ enabled: true, isLoading: false, isError: false, hasData: true, count: null }) === 'UNKNOWN', 'missing count must remain UNKNOWN');
check(sourceStateTone('OBSERVED') === 'cyan', 'OBSERVED must use cyan, not success green');
check(sourceStateTone('EMPTY') === 'warning', 'EMPTY must use caution, not success');
check(sourceStateTone('STALE') === 'warning', 'STALE must use caution');
check(sourceStateTone('UNAVAILABLE') === 'error' && sourceStateTone('ERROR') === 'error', 'unavailable and error must use the failure tone');
check(sourceStateTone('UNKNOWN') === 'default', 'unknown must remain neutral');

check(readCollection([{ id: 'a' }], ['items'])?.length === 1, 'array payload must be recognized');
check(readCollection({ candidates: [{ id: 'a' }] }, ['candidates'])?.length === 1, 'named collection must be recognized');
check(readCollection({ data: { queue: [{ id: 'q' }] } }, ['queue'])?.length === 1, 'nested data collection must be recognized');
check(readCollection({ arbitrary: true }, ['candidates']) === null, 'unrecognized shape must return null, not a false empty list');
check(readCollection(null, ['items']) === null, 'missing payload must return null');
check(parseObservedAt('not-a-date') === null, 'invalid timestamp must not parse');
check(formatObservedAt('not-a-date') === 'READ TIME UNKNOWN', 'invalid timestamp must render as unknown');
check(parseObservedAt('2026-12-09T10:00:00.000Z') !== null, 'valid ISO timestamp must parse');

const contentEngine = read('src/pages/ContentEngine/index.tsx');
check(contentEngine.includes("['content', 'candidates']") && contentEngine.includes("['content', 'queue']"), 'Content Engine must keep candidate and queue queries separate');
check(!/Promise\.all\(\[\s*api\.getContentCandidates\(\),\s*api\.getContentQueue\(\)/.test(contentEngine), 'Content Engine must not couple both reads in one Promise.all');
check(!/setCandidates\(\[\]\)/.test(contentEngine) && !/setQueue\(\[\]\)/.test(contentEngine), 'Content Engine must not clear one source on another source failure');
check(contentEngine.includes('<SourceReadout') && contentEngine.includes("path=\"GET /content/candidates\"") && contentEngine.includes("path=\"GET /content/queue\""), 'Content Engine must expose both source readouts');
check(contentEngine.includes('runGovernedCommand'), 'Content Engine mutations must stay on the governed command path');

const quality = read('src/pages/ContentQuality/index.tsx');
check(quality.includes("['quality', 'posts']") && quality.includes('useBackendQuery'), 'Content Quality must use a workspace-scoped backend query');
check(quality.includes('<SourceReadout') && quality.includes("path=\"GET /quality/posts\""), 'Content Quality must expose its source state');
check(!quality.includes('setInterval(loadData'), 'Content Quality must not run overlapping manual polling');
check(!quality.includes('console.error'), 'Content Quality must not silently swallow read failures');
check(quality.includes('stable post ID') || quality.includes('stable post ID was missing'), 'Content Quality must disclose omitted unidentifiable records');

const predictions = read('src/pages/Predictions/index.tsx');
check(predictions.includes("['engagement-forecast']") && predictions.includes("['prediction-confidence']") && predictions.includes("['optimal-times']"), 'Predictions must keep three independent source queries');
check(!predictions.includes('?? api.getEngagementForecast()'), 'optimal-time source must not fall back to the forecast endpoint');
check(!/const errored = .*&&.*isError/.test(predictions), 'partial endpoint failure must not be collapsed into one all-or-nothing error');
check(predictions.includes('<SourceReadout') && predictions.includes("path=\"GET /predictions/forecast\"") && predictions.includes("path=\"GET /predictions/confidence\"") && predictions.includes("path=\"GET /predictions/optimal-times\""), 'Predictions must expose all three source readouts');
check(predictions.includes('sourceIssue'), 'Predictions must surface partial source degradation');

for (const [name, source] of [
  ['Content Engine', contentEngine],
  ['Content Quality', quality],
  ['Predictions', predictions],
  ['Brands', read('src/pages/Brands/index.tsx')],
  ['Posts stats', read('src/pages/Posts/PostsStats.tsx')],
]) {
  check(!/purple|violet/i.test(source), `${name} must not use purple/violet styling`);
}

const backendQuery = read('src/hooks/useBackendQuery.ts');
check(backendQuery.includes('enabled: isAuthenticated && callerEnabled !== false'), 'workspace query hook must preserve authentication while honoring caller enablement');

if (failures.length) {
  for (const failure of failures) console.error(`FAIL ${failure}`);
  console.error(`\n${failures.length} publishing source truth checks failed.`);
  process.exit(1);
}
console.log(`P168 PUBLISHING SOURCE TRUTH CERTIFICATION: PASS (${passed} checks)`);
