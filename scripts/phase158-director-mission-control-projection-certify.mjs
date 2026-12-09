import fs from 'node:fs';
import assert from 'node:assert/strict';

const api = fs.readFileSync('src/lib/apiClient.ts', 'utf8');
const panel = fs.readFileSync('src/pages/Director/MissionControlProjectionPanel.tsx', 'utf8');
const workspace = fs.readFileSync('src/pages/Director/DirectorWorkspace.tsx', 'utf8');

assert.ok(api.includes('getDirectorMissionControl'), 'API client exposes the mission control projection');
assert.ok(api.includes('/control?limit='), 'API client targets the workspace mission control endpoint');
assert.ok(workspace.includes('<MissionControlProjectionPanel />'), 'Director overview mounts the mission control projection');

for (const field of ['objective', 'task_graph', 'consultations', 'recommendation', 'recovery_history', 'admission']) {
  assert.ok(panel.includes(field), `projection renders ${field}`);
}

assert.ok(panel.includes('NO EXECUTION AUTHORITY'), 'projection states no execution authority');
assert.ok(panel.includes('READ-ONLY'), 'projection labels read-only state');
assert.ok(panel.includes('workspacePolicyAutoAdmitted') && panel.includes('POLICY AUTO-ADMITTED'), 'workspace policy auto-admission is distinguished from the legacy approval path');
assert.ok(panel.includes("'NOT REQUIRED'") && panel.includes('tasks remain planned'), 'automatic admission does not imply human approval or execution authority');
assert.ok(panel.includes('Approval mode') && panel.includes('External actions'), 'approval mode and external-action authority remain separately visible');
assert.ok(!panel.includes('dispatchGovernedCommand'), 'projection never dispatches governed commands');
assert.ok(!panel.includes('runGovernedCommand'), 'projection never runs governed commands');
assert.ok(!panel.includes("method: 'POST'"), 'projection performs no POST');

console.log('P158 PASS — Director Mission Control projection is read-only and wired to the control endpoint');
