import fs from 'node:fs';
import path from 'node:path';
const required=[
 ['src/components/system/OperatorMissionCenter.tsx','mission center'],
 ['src/lib/kcpgDomain.ts','typed KCPG domain'],
 ['src/lib/kcpgTransport.ts','KCPG realtime transport'],
 ['src/components/system/CommandConsole.tsx','governed command console'],
];
let failures=0;
for (const [file,label] of required) {
 const ok=fs.existsSync(file); console.log(`${ok?'PASS':'FAIL'} ${label}`); if(!ok) failures++;
}
const app=fs.readFileSync('src/App.tsx','utf8');
const nav=fs.readFileSync('src/components/layout/Navbar.tsx','utf8');
for (const [ok,label] of [[app.includes('<OperatorMissionCenter />'),'mission center mounted globally'],[nav.includes('setMissionCenterOpen(true)'),'mission center operator entry point'],[fs.readFileSync('src/lib/kcpgTransport.ts','utf8').includes("'/dashboard'"),'dashboard namespace'],[!fs.readFileSync('src/lib/kcpgTransport.ts','utf8').includes('VITE_ORGANISM') ,'no organism endpoint configuration in transport']]) { console.log(`${ok?'PASS':'FAIL'} ${label}`); if(!ok) failures++; }
console.log(`Mission Center certification: ${failures ? 'FAIL' : 'PASS'}`); process.exitCode=failures?1:0;

// Archive UI upgrade regression contracts: the operator experience must remain
// evidence-grounded and unknown command IDs must fail closed.
const consoleSource = fs.readFileSync('src/components/system/CommandConsole.tsx', 'utf8');
const missionSource = fs.readFileSync('src/components/system/OperatorMissionCenter.tsx', 'utf8');
const deckSource = fs.readFileSync('src/pages/Dashboard/CommandDeck.tsx', 'utf8');
const wallSource = fs.readFileSync('src/pages/Dashboard/ObservabilityWall.tsx', 'utf8');
const missionControlSource = fs.readFileSync('src/pages/Director/MissionControlProjectionPanel.tsx', 'utf8');
const uiChecks = [
  [!consoleSource.includes('?? CONTROL_COMMANDS[0]'), 'unknown command IDs cannot fall back to first registered command'],
  [consoleSource.includes('if (!commandSupported || !canReview) return;'), 'unsupported command dispatch is blocked'],
  [consoleSource.includes("result.lifecycle === 'completed' && result.verification === 'verified' ? 'Command verified complete'"), 'console success label requires verified completion'],
  [consoleSource.includes('next.lifecycle === \'completed\' && next.verification === \'verified\' ? \'success\''), 'session activity only marks verified completion as success'],
  [missionSource.includes('filteredCommands') && missionSource.includes('Search available commands'), 'mission center command catalog is searchable'],
  [missionSource.includes('LOCAL POLICY ONLY') && missionSource.includes('GATEWAY CATALOG'), 'local policy fallback is distinguished from live Gateway registry'],
  [missionSource.includes('FRONTEND SESSION LOG') && !missionSource.includes('EVENT PROJECTION'), 'browser activity is not mislabeled as backend event evidence'],
  [missionSource.includes('setCommands([])') && missionSource.includes('setJobs([])'), 'failed refresh clears stale Gateway command and job projections'],
  [deckSource.includes('healthMatrix.slice(0, 4)') && deckSource.includes('No backend service inventory reported'), 'constellation uses observed backend service inventory and explicit unknown state'],
  [deckSource.includes('cd-node-state') && deckSource.includes('item.status'), 'constellation shows per-service reported status'],
  [!wallSource.includes('setWindow') && wallSource.includes('CURRENT SNAPSHOT'), 'observability scope does not pretend to filter historical telemetry'],
  [missionControlSource.includes('workspacePolicyAutoAdmitted') && missionControlSource.includes('POLICY AUTO-ADMITTED'), 'workspace policy auto-admission is distinguished from legacy approval path'],
  [missionControlSource.includes("'NOT REQUIRED'") && missionControlSource.includes('tasks remain planned'), 'policy auto-admission does not display universal human approval or execution authority'],
  [!missionControlSource.includes('projection never auto-admits or auto-executes'), 'Mission Control does not make a false universal no-auto-admission claim'],
  [missionControlSource.includes('projection.workspace_plan_id') && missionControlSource.includes("objective.plan_type === 'workspace_native'"), 'workspace-native plan identity and objective are presented separately from strategic plans'],
];
for (const [passed, label] of uiChecks) {
  console.log(`${passed ? 'PASS' : 'FAIL'} ${label}`);
  if (!passed) failures++;
}
console.log(`Archive UI regression certification: ${uiChecks.filter(([passed]) => passed).length - uiChecks.filter(([passed]) => !passed).length}/${uiChecks.length} passed`);
process.exitCode = failures ? 1 : 0;
