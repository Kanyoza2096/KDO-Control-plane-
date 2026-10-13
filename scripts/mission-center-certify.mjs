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
const consoleSource=fs.readFileSync('src/components/system/CommandConsole.tsx','utf8');
const commandSource=fs.readFileSync('src/lib/controlPlaneCommands.ts','utf8');
const apiSource=fs.readFileSync('src/lib/apiClient.ts','utf8');
for (const [ok,label] of [[app.includes('<OperatorMissionCenter />'),'mission center mounted globally'],[nav.includes('setMissionCenterOpen(true)'),'mission center operator entry point'],[fs.readFileSync('src/lib/kcpgTransport.ts','utf8').includes("'/dashboard'"),'dashboard namespace'],[!fs.readFileSync('src/lib/kcpgTransport.ts','utf8').includes('VITE_ORGANISM') ,'no organism endpoint configuration in transport']]) { console.log(`${ok?'PASS':'FAIL'} ${label}`); if(!ok) failures++; }
for (const [ok,label] of [
 [!consoleSource.includes('?? CONTROL_COMMANDS[0]'),'unknown command cannot fall back to first local command'],
 [consoleSource.includes('if (!commandSupported || !canReview) return;'),'unsupported command dispatch is blocked'],
 [consoleSource.includes('&& isUsingLiveBackendData && wsConnected'),'dispatch requires live feed and realtime link'],
 [consoleSource.includes('Acknowledged — verification pending') && consoleSource.includes('Acknowledged — verification unavailable'),'acknowledgement and unavailable verification are not displayed as completion'],
 [commandSource.includes("response?.verification?.status === 'verified'"),'nested KCPG verification status is recognized'],
 [commandSource.includes('ok: verified'),'command success requires verification'],
 [consoleSource.includes('const hasRationale = command.risk === \'safe\' || Boolean(reason.trim())'),'mutating commands require operator rationale in console'],
 [commandSource.includes('operator_reason: reason') && commandSource.includes('operator rationale is required'),'operator rationale is enforced and sent with dispatch'],
 [fs.readFileSync('src/components/system/OperatorMissionCenter.tsx','utf8').includes('filteredCommands'),'mission center command catalog is searchable'],
 [apiSource.includes('getCommandTransaction') && apiSource.includes('/transactions/${encodeURIComponent(transactionId)}'),'durable command recovery endpoint is wired'],
 [consoleSource.includes('RECOVER DURABLE TRANSACTION') && consoleSource.includes('Do not retry blindly'),'uncertain commands expose recovery and no-blind-retry guidance'],
]) { console.log(`${ok?'PASS':'FAIL'} ${label}`); if(!ok) failures++; }
console.log(`Mission Center certification: ${failures ? 'FAIL' : 'PASS'}`); process.exitCode=failures?1:0;
