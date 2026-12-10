import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../src/styles/kdo-visual-standard.css', import.meta.url), 'utf8');
const indexCss = readFileSync(new URL('../src/index.css', import.meta.url), 'utf8');
const dashboard = readFileSync(new URL('../src/pages/Dashboard/index.tsx', import.meta.url), 'utf8');
const missionBrief = readFileSync(new URL('../src/components/mission/MissionSituationBrief.tsx', import.meta.url), 'utf8');
const workforceOperations = readFileSync(new URL('../src/pages/WorkforceOperations/index.tsx', import.meta.url), 'utf8');
const deploymentTopology = readFileSync(new URL('../src/pages/DeploymentTopology/index.tsx', import.meta.url), 'utf8');
const connectorFabric = readFileSync(new URL('../src/pages/ConnectorFabric/index.tsx', import.meta.url), 'utf8');
const heartbeatTable = readFileSync(new URL('../src/pages/Heartbeat/ServicesRespondingTable.tsx', import.meta.url), 'utf8');
const heartbeatTypes = readFileSync(new URL('../src/pages/Heartbeat/types.ts', import.meta.url), 'utf8');
const heartbeatPage = readFileSync(new URL('../src/pages/Heartbeat/index.tsx', import.meta.url), 'utf8');
const heartbeatPulse = readFileSync(new URL('../src/pages/Heartbeat/LiveHeartbeatPulse.tsx', import.meta.url), 'utf8');
const heartbeatHeader = readFileSync(new URL('../src/pages/Heartbeat/HeartbeatHeader.tsx', import.meta.url), 'utf8');

const requirements = [
  ['readable operational labels', /\.mc-page \.mc-label[\s\S]*?font-size:\s*10px/],
  ['readable evidence detail', /\.mc-page \.mc-detail[\s\S]*?font-size:\s*11px/],
  ['distinct evidence surfaces', /\.mc-page \.mc-panel[\s\S]*?border-radius:\s*18px/],
  ['keyboard focus visibility', /\.mc-page \.mc-evidence\[role="button"\]:focus-visible/],
  ['tablet authority layout', /@media\s*\(max-width:\s*1023px\)[\s\S]*?\.mc-page \.mc-authority[\s\S]*?grid-template-columns:\s*repeat\(2/],
  ['mobile single-column evidence', /@media\s*\(max-width:\s*639px\)[\s\S]*?\.mc-page \.mc-source-grid[\s\S]*?grid-template-columns:\s*minmax\(0, 1fr\)/],
  ['reduced-motion support', /prefers-reduced-motion:\s*reduce/],
  ['light-theme support', /data-kdo-theme="light"/],
];

for (const [name, pattern] of requirements) {
  assert.match(css, pattern, `Missing visual standard: ${name}`);
}

assert.match(indexCss, /@import\s+"\.\/styles\/kdo-visual-standard\.css";/, 'Visual standard must be imported into the application stylesheet.');
assert.ok(indexCss.indexOf('kdo-visual-standard.css') > indexCss.indexOf('schedule-composer.css'), 'Visual standard must load after legacy refinement layers.');

assert.match(dashboard, /<MissionSituationBrief context={missionContext}/, 'Mission Overview must render the evidence-led situation brief.');
assert.ok(dashboard.indexOf('<MissionSituationBrief') < dashboard.indexOf('<MissionTimeline'), 'Situation brief must precede detailed mission activity.');
for (const field of ['identity.missionId', 'identity.status', 'graph.nodes.length', 'graph.edges.length', 'timelineSources', 'context.sources']) {
  assert.ok(missionBrief.includes(field), `Mission situation brief must project existing evidence field: ${field}`);
}
assert.match(missionBrief, /type \{ MissionContext, MissionSourceEvidence, MissionSourceState \}/, 'Situation brief must use the shared mission context contract.');
assert.doesNotMatch(missionBrief, /fetch\(|axios\.|api\./, 'Situation brief must not create an independent data path.');
assert.match(workforceOperations, /workersExposed \? workers\.length : 'NOT EXPOSED'/, 'Agent roster must distinguish an exposed empty roster from an unavailable roster.');
assert.match(workforceOperations, /coordinationCoverage\.map/, 'Agent workspace must expose coordination contract coverage.');
assert.match(workforceOperations, /An exposed empty collection means zero records were returned/, 'Agent workspace must explain empty versus unavailable evidence.');
assert.match(workforceOperations, /No workers are fabricated here/, 'Agent workspace must explicitly prohibit synthetic worker records.');

assert.match(deploymentTopology, /topologyNodesExposed/, 'Infrastructure topology must track whether the node collection was actually exposed.');
assert.match(deploymentTopology, /topologyEdgesExposed/, 'Infrastructure topology must track whether the dependency collection was actually exposed.');
assert.match(deploymentTopology, /deepHealthObservedAt/, 'Infrastructure topology must retain a per-source deep-health observation timestamp.');
assert.match(deploymentTopology, /TOPOLOGY EVIDENCE COVERAGE/, 'Infrastructure workspace must render explicit topology evidence coverage.');
assert.match(deploymentTopology, /EMPTY · 0/, 'Infrastructure workspace must distinguish an exposed empty collection from a missing collection.');
assert.match(deploymentTopology, /NOT EXPOSED/, 'Infrastructure workspace must not infer a zero count from an absent collection contract.');
assert.match(deploymentTopology, /No valid topology snapshot has been observed/, 'Infrastructure workspace must distinguish an unavailable snapshot from an empty inventory.');
assert.match(deploymentTopology, /Zero nodes were returned in the exposed collection/, 'Infrastructure workspace must describe a genuine empty node collection accurately.');

assert.match(connectorFabric, /providersExposed/, 'Connector fabric must track whether provider collections are exposed.');
assert.match(connectorFabric, /adaptersExposed/, 'Connector fabric must track whether adapter collections are exposed.');
assert.match(connectorFabric, /contractsExposed/, 'Connector fabric must track whether contract collections are exposed.');
assert.match(connectorFabric, /Collection not exposed by contract/, 'Connector fabric must distinguish missing collections from empty collections.');
assert.match(connectorFabric, /No records returned/, 'Connector fabric must explicitly label exposed empty collections.');
assert.match(connectorFabric, /NOT REPORTED/, 'Connector evidence coverage must distinguish missing coverage fields from an explicit negative result.');
assert.match(connectorFabric, /typeof flat === 'boolean' \? flat : null/, 'Connector evidence coverage must preserve unknown when the backend omits a coverage field.');

assert.match(heartbeatTable, /svc\.status === 'responding'[\s\S]*?CheckCircle2/, 'Heartbeat must reserve the positive status icon for responding services.');
assert.match(heartbeatTable, /svc\.status === 'slow'[\s\S]*?AlertTriangle/, 'Heartbeat must use a warning indicator for slow services.');
assert.match(heartbeatTable, /CircleHelp/, 'Heartbeat must use a neutral indicator for unknown or unresponsive services.');
assert.match(heartbeatTable, /latencyMs == null \? '—'/, 'Heartbeat must not render missing latency as a numeric value.');
assert.match(heartbeatTable, /No service is assumed to be responding/, 'Heartbeat must explain an empty service list without implying service health.');
assert.match(heartbeatTypes, /latencyMs: number \| null/, 'Heartbeat contract must allow latency to be unavailable.');
assert.match(heartbeatTypes, /'unresponsive' \| 'unknown'/, 'Heartbeat contract must preserve unresponsive and unknown states.');

assert.match(heartbeatPage, /Promise\.allSettled/, 'Heartbeat feeds must refresh independently so one endpoint failure cannot block the others.');
assert.match(heartbeatPage, /refreshInFlight/, 'Heartbeat polling must prevent overlapping refresh cycles.');
assert.match(heartbeatPage, /SOURCE FRESHNESS/, 'Heartbeat page must expose per-source freshness.');
assert.match(heartbeatPage, /Last successful observation/, 'Heartbeat freshness must show the last successful observation time.');
assert.match(heartbeatPage, /sourceFailure/, 'Heartbeat refresh failures must preserve and label prior observations as stale.');
assert.match(heartbeatPage, /'not-exposed'/, 'Heartbeat must distinguish an absent response collection from an exposed empty one.');
assert.match(heartbeatPage, /services: \{ state: 'observed'/, 'An exposed empty service array must count as an observed backend response.');
assert.match(heartbeatPulse, /freshnessState === 'observed'/, 'Heartbeat pulse animation must only run for a fresh observation.');
assert.match(heartbeatPulse, /STALE ·/, 'A retained stale BPM value must be labelled stale.');
assert.match(heartbeatHeader, /freshnessState === 'stale' \? 'warning'/, 'Heartbeat header must not present a stale last-beat timestamp as healthy.');
assert.match(heartbeatPage, /freshnessState=\{sources\.heartbeat\.state\}/, 'Heartbeat page must pass source freshness into the header.');

console.log(`KDO visual standard certified: ${requirements.length} presentation contracts plus Mission Overview evidence projection, source contract reuse, import order, responsive layouts, accessibility and theme support.`);
