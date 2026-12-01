import assert from 'node:assert/strict';
import fs from 'node:fs';

const source = fs.readFileSync('src/pages/Director/SwarmMissionControlPanel.tsx', 'utf8');
const start = source.indexOf('async function refresh()');
const end = source.indexOf('useEffect(() => { void refresh(); }, [missionId]);', start);
assert.ok(start >= 0 && end > start, 'worker-wave refresh function must be present');
const refresh = source.slice(start, end);
const workspaceIndex = refresh.indexOf('api.getDirectorMissions(100, 0)');
const missionGuard = refresh.indexOf('if (!workspaceMission)');
const waveRead = refresh.indexOf('api.getDirectorWorkerWaves(missionId, 50)');
assert.ok(workspaceIndex >= 0, 'refresh must load the authenticated workspace mission index');
assert.ok(missionGuard > workspaceIndex, 'refresh must match the requested mission after loading the workspace index');
assert.ok(waveRead > missionGuard, 'worker-wave read must occur only after workspace mission validation');
assert.match(refresh, /no wave request was made/i, 'out-of-scope mission must be reported without calling the wave API');
console.log('Director worker-wave workspace-scope guard checks passed.');
