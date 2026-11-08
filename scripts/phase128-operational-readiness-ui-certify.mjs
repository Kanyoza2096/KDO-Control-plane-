import fs from 'node:fs';
import assert from 'node:assert/strict';

const heartbeatPage = fs.readFileSync('src/pages/Heartbeat/index.tsx', 'utf8');
const heartbeatHeader = fs.readFileSync('src/pages/Heartbeat/HeartbeatHeader.tsx', 'utf8');
const heartbeatPulse = fs.readFileSync('src/pages/Heartbeat/LiveHeartbeatPulse.tsx', 'utf8');
const backendQuery = fs.readFileSync('src/hooks/useBackendQuery.ts', 'utf8');

const checks = [
  ['heartbeat observations remain nullable until backend evidence arrives', /useState<number \| null>\(null\)/.test(heartbeatPage) && /useState<string \| null>\(null\)/.test(heartbeatPage)],
  ['heartbeat header accepts unknown values without unsafe number formatting', /beatCount: number \| null/.test(heartbeatHeader) && /beatCount === null \? '—' : beatCount\.toLocaleString\(\)/.test(heartbeatHeader)],
  ['heartbeat pulse renders unknown BPM and suppresses evidence animation', /bpm: number \| null/.test(heartbeatPulse) && /bpm === null \? 'UNKNOWN'/.test(heartbeatPulse) && /hasHeartbeatEvidence &&/.test(heartbeatPulse)],
  ['backend query keys include the active workspace', /\[\.\.\.baseKey, '__workspace', workspaceId \|\| '__unbound__'\]/.test(backendQuery)],
  ['previous workspace query cache is removed on workspace change', /queryClient\.removeQueries/.test(backendQuery) && /query\.queryKey\[query\.queryKey\.length - 2\] === '__workspace'/.test(backendQuery) && /query\.queryKey\[query\.queryKey\.length - 1\] === previous/.test(backendQuery)],
];

for (const [name, passed] of checks) {
  assert.ok(passed, `FAIL: ${name}`);
  console.log(`PASS — ${name}`);
}
console.log(`P128 OPERATIONAL READINESS UI CERTIFICATION: PASS (${checks.length} static checks)`);
console.log('Scope: static source assertions; this does not replace browser runtime, gateway isolation, or production integration tests.');
