import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'vite';

const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
let passed = 0;
const check = (name, fn) => {
  try {
    fn();
    passed += 1;
    console.log(`PASS ${name}`);
  } catch (error) {
    console.error(`FAIL ${name}`);
    throw error;
  }
};

try {
  const primitives = await vite.ssrLoadModule('/src/pages/Director/DirectorDeckPrimitives.tsx');
  const source = await vite.ssrLoadModule('/src/pages/Director/useDirectorSource.ts');
  const core = await vite.ssrLoadModule('/src/pages/Director/useDirectorCore.ts');
  const timeline = await vite.ssrLoadModule('/src/pages/Director/directorTimeline.ts');

  check('verified is the only green status', () => {
    assert.equal(primitives.toneForStatus('verified'), 'verified');
    assert.equal(primitives.toneForStatus('healthy'), 'verified');
    assert.equal(primitives.toneForStatus('completed'), 'active');
    assert.equal(primitives.toneForStatus('approved'), 'active');
    assert.equal(primitives.toneForStatus('failed'), 'danger');
    assert.equal(primitives.toneForStatus('unavailable'), 'danger');
    assert.equal(primitives.toneForStatus('stale'), 'caution');
    assert.equal(primitives.toneForStatus('unhealthy'), 'neutral');
  });

  check('unknown timestamps are not rendered as observed time', () => {
    assert.equal(primitives.formatRelative(null), 'time not supplied');
    assert.equal(primitives.formatTime(null), 'TIME UNKNOWN');
    assert.equal(primitives.formatDateTime(undefined), 'TIME UNKNOWN');
    assert.equal(source.sourceTimestamp({ observed_at: 'not-a-date' }), null);
    assert.ok(source.sourceTimestamp({ observed_at: '2026-12-08T09:41:00.000Z' }) > 0);
  });

  check('timeline sorts by valid time and leaves unknown timestamps last', () => {
    const ordered = timeline.orderTimelineEvents([
      { id: 'old', timestamp: '2026-12-08T09:00:00.000Z' },
      { id: 'invalid', timestamp: 'not-a-date' },
      { id: 'new', timestamp: '2026-12-08T09:20:00.000Z' },
      { id: 'missing' },
    ]);
    assert.deepEqual(ordered.map(({ event }) => event.id), ['new', 'old', 'invalid', 'missing']);
    assert.equal(ordered[2].at, null);
    assert.equal(ordered[3].at, null);
  });

  check('record counts distinguish empty from unrecognised', () => {
    assert.equal(source.countRecords([]), 0);
    assert.equal(source.countRecords({ missions: [{}, {}] }), 2);
    assert.equal(source.countRecords({ arbitrary: true }), null);
  });

  check('posture remains unknown without an observed Meta status', () => {
    assert.equal(core.postureFromMeta({ state: 'LOADING', data: null }).label, 'UNKNOWN');
    assert.equal(core.postureFromMeta({ state: 'UNAVAILABLE', data: null }).label, 'UNKNOWN');
    assert.equal(core.postureFromMeta({ state: 'OBSERVED', data: { overall: 'not-a-vocabulary' } }).label, 'UNKNOWN');
    assert.equal(core.postureFromMeta({ state: 'OBSERVED', data: { overall: 'healthy' } }).label, 'HEALTHY');
    assert.equal(core.postureFromMeta({ state: 'OBSERVED', data: { overall: 'degraded' } }).label, 'DEGRADED');
    assert.equal(core.postureFromMeta({ state: 'STALE', data: { overall: 'critical' } }).label, 'STALE');
  });

  check('attention cannot be established from unavailable sources', () => {
    assert.equal(core.deriveAttention(null, null, null, null, 0), null);
    assert.deepEqual(core.deriveAttention([], [], [], null, 0), []);
  });

  check('explicit approval and degraded evidence become attention items', () => {
    const items = core.deriveAttention(
      [{ id: 't1', missionId: 'm1', status: 'approval_required', description: 'Needs approval', at: 1, raw: {} }],
      [],
      [],
      null,
      2,
    );
    assert.equal(items.some((item) => item.kind === 'APPROVAL'), true);
    assert.equal(items.some((item) => item.kind === 'EVIDENCE' && item.severity === 'warning'), true);
  });

  check('critical alerts stay critical', () => {
    const items = core.deriveAttention([], [], [{ id: 'a1', title: 'Contradiction', severity: 'critical', status: 'open', at: 1, raw: {} }], null, 0);
    assert.equal(items[0].severity, 'critical');
  });

  const sourceCode = readFileSync('src/pages/Director/useDirectorSource.ts', 'utf8');
  check('workspace invalidation and out-of-order protection are present', () => {
    assert.match(sourceCode, /generationRef\.current \+= 1/);
    assert.match(sourceCode, /generation !== generationRef\.current/);
    assert.match(sourceCode, /state: 'LOADING'/);
    assert.match(sourceCode, /data: null/);
  });

  check('polling is non-overlapping and visibility-aware', () => {
    assert.match(sourceCode, /if \(inFlightRef\.current\) return/);
    assert.match(sourceCode, /document\.visibilityState === 'visible'/);
  });

  const missions = readFileSync('src/pages/Director/DirectorMissionsView.tsx', 'utf8');
  check('mission timeline distinguishes loading, unavailable and empty', () => {
    assert.match(missions, /isSourcePending\(detail\.timeline\.state\)/);
    assert.match(missions, /detail\.timeline\.state === 'UNAVAILABLE'/);
    assert.match(missions, /timelineEvents\.length === 0/);
    assert.match(missions, /No timeline events returned/);
    assert.match(missions, /orderTimelineEvents\(timelineEvents\)/);
    assert.match(missions, /progress \{.*UNKNOWN/);
  });

  const governance = readFileSync('src/pages/Director/DirectorGovernanceView.tsx', 'utf8');
  check('approval dispatch only uses the governed command pipeline', () => {
    assert.match(governance, /runGovernedCommand/);
    assert.match(governance, /director\.task\.approve/);
    assert.match(governance, /director\.task\.reject/);
    assert.equal(governance.includes('api.'), false);
    assert.equal(governance.includes('fetch('), false);
    assert.match(governance, /const approvalsEnabled = guardianFresh && locked === false/);
    assert.match(governance, /if \(!approvalsEnabled\)/);
    assert.match(governance, /disabled=\{!canApprove \|\| busy \|\| !approvalsEnabled\}/);
  });

  const palette = readFileSync('src/pages/Director/DirectorCommandPalette.tsx', 'utf8');
  check('command palette never dispatches work', () => {
    assert.equal(palette.includes('runGovernedCommand'), false);
    assert.equal(palette.includes('fetch('), false);
    assert.equal(palette.includes('dispatchGovernedCommand'), false);
  });

  const decisions = readFileSync('src/pages/Director/DirectorDecisionsView.tsx', 'utf8');
  check('decision context is explicitly workspace-scoped, not fabricated', () => {
    assert.match(decisions, /not a decision-scoped detail contract/);
    assert.match(decisions, /admission and execution remain separate/);
    assert.match(decisions, /const contextUnavailable/);
    assert.match(decisions, /contextValue\(facts.length\)/);
  });

  const engines = readFileSync('src/pages/Director/DirectorEnginesView.tsx', 'utf8');
  check('engine roster does not invent topology', () => {
    assert.match(engines, /No workforce is inferred/);
    assert.match(engines, /not readiness/);
    assert.match(engines, /sourceCount\(engines\)/);
    assert.match(engines, /source.state === 'UNAVAILABLE'/);
  });

  const memory = readFileSync('src/pages/Director/DirectorMemoryView.tsx', 'utf8');
  check('decision memory is marked unavailable without a contract', () => {
    assert.match(memory, /Decision memory is not available/);
    assert.match(memory, /GET \/director\/memory\/search/);
  });

  const deck = readFileSync('src/pages/Director/DirectorDeck.tsx', 'utf8');
  check('source rail is derived from authoritative source health', () => {
    assert.match(deck, /core\.sourceHealth\.map/);
    assert.match(deck, /sourceTone\(source\.state\)/);
    assert.match(deck, /Source observation states/);
  });

  check('mode shortcuts are guarded and never intercept text entry', () => {
    assert.match(deck, /aria-keyshortcuts/);
    assert.match(deck, /paletteOpen \|\| event\.metaKey \|\| event\.ctrlKey \|\| event\.altKey/);
    assert.match(deck, /closest\('input, textarea, select, \[contenteditable="true"\]'\)/);
  });

  check('deck itself never dispatches a governed command or direct API mutation', () => {
    assert.equal(deck.includes('runGovernedCommand'), false);
    assert.equal(deck.includes('fetch('), false);
  });

  check('density preference is local presentation state only', () => {
    assert.match(deck, /kdo\.director\.density/);
    assert.match(deck, /aria-pressed=\{density === 'compact'\}/);
  });

  const missionView = readFileSync('src/pages/Director/DirectorMissionsView.tsx', 'utf8');
  check('mission index filter is local and does not fabricate records', () => {
    assert.match(missionView, /filteredMissions/);
    assert.match(missionView, /No missions match the filter/);
    assert.match(missionView, /aria-label="Filter missions by identifier, status or phase"/);
  });

  const deckCss = readFileSync('src/pages/Director/director-command-deck.css', 'utf8');
  check('new deck styles preserve the midnight/cyan palette without purple', () => {
    assert.equal(/purple|violet/i.test(deckCss), false);
    assert.match(deckCss, /--dd-cyan: #22d3ee/);
    assert.match(deckCss, /--dd-amber: #fbbf24/);
  });

  check('motion is choreographed and respects reduced motion', () => {
    assert.match(deckCss, /@keyframes kdo-dd-view-in/);
    assert.match(deckCss, /@keyframes kdo-dd-rise/);
    assert.match(deckCss, /prefers-reduced-motion: reduce/);
    assert.match(deckCss, /animation: none !important/);
  });

  console.log(`\n${passed} Director command deck checks passed.`);
} finally {
  await vite.close();
}
