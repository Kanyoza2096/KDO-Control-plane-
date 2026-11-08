import fs from 'node:fs';
import assert from 'node:assert/strict';

const liveLogs = fs.readFileSync('src/pages/LiveLogs/index.tsx', 'utf8');
const liveHeader = fs.readFileSync('src/pages/LiveLogs/LiveLogsHeader.tsx', 'utf8');
const guardianLogs = fs.readFileSync('src/pages/Guardian/LiveLogStreaming.tsx', 'utf8');
const logViewer = fs.readFileSync('src/pages/LiveLogs/LogViewer.tsx', 'utf8');

const checks = [
  ['live logs use an explicit eight-second REST polling interval', /refetchInterval: 8_000/.test(liveLogs) && /REST POLLING · 8s/.test(liveLogs)],
  ['live logs header no longer claims push streaming', /REST polling, not push streaming/.test(liveHeader) && !/STREAMING ACTIVE|LIVE KERNEL/.test(liveHeader)],
  ['manual refresh refreshes the actual log and trace queries', /logsQuery\.refetch\(\)/.test(liveLogs) && /tracesQuery\.refetch\(\)/.test(liveLogs)],
  ['non-functional pause, export and clear controls are absent from the header', !/Pause|Resume|Export|Clear/.test(liveHeader)],
  ['guardian log panel identifies its ten-second REST polling cadence', /refetchInterval: 10_000/.test(guardianLogs) && /REST POLLING · 10s/.test(guardianLogs)],
  ['log viewer uses polling terminology rather than streaming terminology', /isPolling/.test(logViewer) && /AUTO-REFRESH/.test(logViewer) && !/STREAMING ACTIVE/.test(logViewer)],
];

for (const [name, passed] of checks) {
  assert.ok(passed, `FAIL: ${name}`);
  console.log(`PASS — ${name}`);
}
console.log(`P130 LOG POLLING TRUTH CERTIFICATION: PASS (${checks.length} static checks)`);
console.log('Scope: static source assertions; this does not validate the upstream log endpoint or live delivery latency.');
