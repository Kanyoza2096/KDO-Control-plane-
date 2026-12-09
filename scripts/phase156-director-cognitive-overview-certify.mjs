import assert from 'node:assert/strict';
import fs from 'node:fs';

const workspace = fs.readFileSync('src/pages/Director/DirectorWorkspace.tsx', 'utf8');
const experience = fs.readFileSync('src/pages/Director/DirectorExperience.tsx', 'utf8');
const panel = fs.readFileSync('src/pages/Director/DirectorCognitionPanel.tsx', 'utf8');
const styles = fs.readFileSync('src/pages/Director/director-experience.css', 'utf8');
const situation = fs.readFileSync('src/pages/Director/DirectorSituationView.tsx', 'utf8').replace(/\s+/g, ' ');
const deckStyles = fs.readFileSync('src/pages/Director/director-command-deck.css', 'utf8');

const checks = [
  [
    'organisational situation board is mounted in Mission Control',
    workspace.includes('dx-situation-board') &&
      workspace.includes('{tab === \'overview\' && <>') &&
      workspace.indexOf('dx-situation-board') < workspace.indexOf('{tab === \'cognition\' &&'),
  ],
  [
    'decision context counts distinguish observed arrays from unknown values',
    ['facts', 'inferences', 'unknowns', 'conflicts'].every((key) =>
      workspace.includes(`Array.isArray(decisionContext.${key})`)) &&
      workspace.includes('WAITING FOR SOURCE EVIDENCE'),
  ],
  [
    'mission queue includes explicit approval and awaiting-approval states',
    ['approval', 'approval_required', 'awaiting_approval', 'pending_approval'].every((status) =>
      workspace.includes(`'${status}'`)),
  ],
  [
    'Mission Control feeds retain last-success timestamps and distinguish stale, unavailable and unknown states',
    workspace.includes('observedAt?: number | null') &&
      workspace.includes('function feedCondition(') &&
      workspace.includes("'STALE'") &&
      workspace.includes('current[key].observedAt') &&
      workspace.includes('Last good read') &&
      workspace.includes('Last attempt') &&
      workspace.includes('return feed.observed ? \'STALE\' : \'UNAVAILABLE\';'),
  ],
  [
    'Mission Control situation cards disclose their exact source routes',
    workspace.includes('GET /director/decision-context?max_age_seconds=300') &&
      workspace.includes('GET /director/missions/graph') &&
      workspace.includes('GET /director/decisions?limit=50') &&
      workspace.includes('GET /director/alerts?limit=50') &&
      workspace.includes('GET /director/signals?limit=50') &&
      workspace.includes('GET /commands/transactions/recent?limit=50'),
  ],
  [
    'recent activity is derived from timestamped source records',
    workspace.includes('const timeline = useMemo') &&
      ['decisionRows', 'alertRows', 'taskRows', 'signalRows', 'commandTransactionRows'].every((source) =>
        workspace.includes(source)) &&
      workspace.includes('.filter((item) => item.at !== null)'),
  ],
  [
    'OODA intelligence surface uses the existing authenticated read methods',
    ['getDirectorOodaState', 'getDirectorOodaWorldModel', 'getDirectorOodaPriorities',
      'getDirectorOodaCausalInsights', 'getDirectorOodaLearnerReport',
      'getDirectorOodaIntelligenceReport'].every((method) => panel.includes(method)),
  ],
  [
    'learning metrics disclose the intelligence and learner report sources and their freshness',
    panel.includes('GET /director/ooda/intelligence-report') &&
      panel.includes('GET /director/ooda/learner-report') &&
      panel.includes('feedState(feeds.intelligence)') &&
      panel.includes('feedState(feeds.learner)'),
  ],
  [
    'OODA evidence cards disclose their exact Director API route',
    ['GET /director/ooda/state', 'GET /director/ooda/world-model', 'GET /director/ooda/priorities', 'GET /director/ooda/causal-insights'].every((route) => panel.includes(`source="${route}"`)) &&
      panel.includes('dx-ooda-card__source'),
  ],
  [
    'OODA feeds preserve last-success timestamps and visibly distinguish stale from unavailable data',
    panel.includes('observedAt') &&
      panel.includes('is-stale') &&
      panel.includes('STALE') &&
      panel.includes('Last successful read') &&
      panel.includes('last successful value retained') &&
      panel.includes('observedAt: current[key].observedAt'),
  ],
  [
    'OODA intelligence surface does not dispatch governed operations',
    !panel.includes('runGovernedCommand') &&
      !panel.includes('dispatchGovernedCommand') &&
      !panel.includes('executeDirector'),
  ],
  [
    'OODA surface explicitly separates existing diagnostics from advanced cognition PR 514',
    panel.includes('separate evidence stream from Director cognition PR #514') &&
      panel.includes('not a live readout of the newer advanced cognition engine'),
  ],
  [
    'cross-engine comparison itemises only source-supplied agreements and conflicts',
    workspace.includes('function ComparisonEvidenceBreakdown') &&
      ['agreements', 'disagreements', 'conflicts', 'unknowns', 'unmatched'].every((key) =>
        workspace.includes(`key: '${key}'`)) &&
      workspace.includes('no category counts are inferred') &&
      workspace.includes('Complete comparison payload · source record'),
  ],
  [
    'collaboration view exposes directed persisted engine-to-engine exchanges',
    workspace.includes('function CollaborationExchangeTopology') &&
      workspace.includes('Outbound follow-ups') &&
      workspace.includes('Inbound peer requests') &&
      workspace.includes('persisted follow-up question and response records') &&
      workspace.includes('<CollaborationExchangeTopology consultations='),
  ],
  [
    'command deck clearly separates source-bound operations from advanced cognition design targets',
    situation.includes('source-bound picture') &&
      situation.includes('remain design targets until their authoritative backend contracts and runtime evidence are connected') &&
      situation.includes('CAPABILITY DIRECTION · DESIGN TARGETS') &&
      situation.includes('Intelligence is advisory'),
  ],
  [
    'Mission Control avoids claiming a continuously live picture when it is based on refreshed source snapshots',
    workspace.includes('Source-backed operating picture assembled from the latest Director workspace responses') &&
      !workspace.includes('Live operating picture assembled from the Director'),
  ],
  [
    'architectural cognition map is clearly marked as a design target',
    situation.includes('CAPABILITY DIRECTION · DESIGN TARGETS') &&
      situation.includes('World model') &&
      situation.includes('Confidence calibration') &&
      situation.includes('Causal attribution') &&
      situation.includes('Meta-cognition'),
  ],
  [
    'new situation and cognition workspaces have responsive and reduced-motion styles',
    styles.includes('.dx-situation-board') &&
      styles.includes('@media(max-width:400px)') &&
      styles.includes('.dx-ooda-workspace *{animation:none!important') &&
      deckStyles.includes('@media (max-width: 700px)') &&
      deckStyles.includes('@media (prefers-reduced-motion: reduce)') &&
      deckStyles.includes('.kdo-dd-design-targets'),
  ],
];

for (const [name, passed] of checks) {
  assert.equal(passed, true, name);
  process.stdout.write(`PASS ${name}\\n`);
}
process.stdout.write(`\\n${checks.length} Director cognition overview contract checks passed.\\n`);
