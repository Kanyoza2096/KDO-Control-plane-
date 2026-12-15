import fs from 'node:fs';
import assert from 'node:assert/strict';

const api = fs.readFileSync('src/lib/apiClient.ts', 'utf8');
const panel = fs.readFileSync('src/pages/Director/MissionControlProjectionPanel.tsx', 'utf8');
const workspace = fs.readFileSync('src/pages/Director/DirectorWorkspace.tsx', 'utf8');
const platformIncidentPanel = fs.readFileSync('src/pages/Director/PlatformIncidentInvestigationPanel.tsx', 'utf8');

assert.ok(api.includes('getDirectorMissionControl'), 'API client exposes the mission control projection');
assert.ok(api.includes('/control?limit='), 'API client targets the workspace mission control endpoint');
assert.ok(workspace.includes('<MissionControlProjectionPanel />'), 'Director overview mounts the mission control projection');

for (const field of ['objective', 'task_graph', 'consultations', 'recommendation', 'recovery_history', 'admission']) {
  assert.ok(panel.includes(field), `projection renders ${field}`);
}

assert.ok(panel.includes('NO EXECUTION AUTHORITY'), 'projection states no execution authority');
assert.ok(panel.includes("event?.event_type ?? '') === 'mission.partial'"), 'final advisory decision is sourced from the persisted partial mission event');
assert.ok(panel.includes('Director advisory decision & evidence'), 'operator view presents a human-readable final advisory decision section');
assert.ok(panel.includes('specialistContributions'), 'operator view renders persisted specialist contribution records');
assert.ok(panel.includes('contribution.evidence'), 'operator view exposes specialist evidence references');
assert.ok(panel.includes('projection.evidence_refs'), 'operator view exposes mission evidence references');
assert.ok(panel.includes('Advisory only. This conclusion and its evidence do not approve pending tasks'), 'decision evidence is explicitly separated from execution authority');
assert.ok(!panel.includes('JSON.stringify(contribution'), 'specialist evidence is not dumped as raw JSON');
assert.ok(panel.includes('READ-ONLY'), 'projection labels read-only state');
assert.ok(panel.includes('Recommendation → strategic plan → mission admission'), 'admission transition is explicit');
assert.ok(!panel.includes('dispatchGovernedCommand'), 'projection never dispatches governed commands');
assert.ok(!panel.includes('runGovernedCommand'), 'projection never runs governed commands');
assert.ok(!panel.includes("method: 'POST'"), 'projection performs no POST');


assert.ok(api.includes('getDirectorPlatformIncidents'), 'API client exposes the platform incident index');
assert.ok(api.includes('getDirectorPlatformIncidentControl'), 'API client exposes the platform incident detail projection');
assert.ok(workspace.includes('canViewPlatformIncidentInvestigations'), 'platform incident panel is gated by trusted platform authority');
assert.ok(workspace.includes('<PlatformIncidentInvestigationPanel authorized={canViewPlatformIncidentInvestigations} />'), 'platform incident panel is mounted only for platform super admins');
assert.ok(platformIncidentPanel.includes('/platform/incidents') || api.includes('/platform/incidents'), 'platform incident panel is connected to the dedicated platform read routes');
assert.ok(platformIncidentPanel.includes('Director\'s final advisory decision'), 'platform incident panel displays the Director advisory decision');
assert.ok(platformIncidentPanel.includes('Specialist findings'), 'platform incident panel displays specialist evidence');
assert.ok(platformIncidentPanel.includes('do not approve pending tasks or authorize retries'), 'platform incident panel keeps the execution boundary explicit');
assert.ok(!platformIncidentPanel.includes('JSON.stringify'), 'platform incident panel does not expose raw JSON by default');
assert.ok(!platformIncidentPanel.includes("method: 'POST'"), 'platform incident panel performs no mutations');

console.log('P158 PASS — Director Mission Control projection is read-only and wired to the control endpoint');
