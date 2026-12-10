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
  ['log viewer header stacks on narrow screens instead of compressing labels', logViewer.includes('flex flex-col gap-2 border-b') && logViewer.includes('xl:flex-row xl:items-center xl:justify-between') && logViewer.includes('whitespace-nowrap">LOG RECORDS')],
  ['log viewer filter controls wrap and retain touch-sized padding', logViewer.includes('flex flex-wrap items-center gap-1.5') && logViewer.includes('px-2 py-1 text-[10px] font-mono')],
  ['log rows stack metadata above the message on narrow screens', logViewer.includes('group flex flex-col gap-1') && logViewer.includes('lg:flex-row lg:items-start') && logViewer.includes('[overflow-wrap:anywhere]')],
  ['copy action is touch reachable and has an accessible name', logViewer.includes('aria-label={`Copy log line ${id}`}') && logViewer.includes('lg:opacity-0') && logViewer.includes('lg:group-hover:opacity-100')],
  ['log console uses edge-to-edge padding instead of the generic card inset', logViewer.includes('overflow-hidden p-0')],
];

for (const [name, passed] of checks) {
  assert.ok(passed, `FAIL: ${name}`);
  console.log(`PASS — ${name}`);
}
console.log(`P130 LOG POLLING TRUTH CERTIFICATION: PASS (${checks.length} static checks)`);
console.log('Scope: static source assertions; this does not validate the upstream log endpoint or live delivery latency.');
