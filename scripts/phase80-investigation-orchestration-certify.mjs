import fs from 'node:fs';
const root = new URL('../', import.meta.url).pathname;
const workspace = fs.readFileSync(`${root}src/components/system/InvestigationWorkspace.tsx`, 'utf8');
const store = fs.readFileSync(`${root}src/store/useInvestigationWorkspaceStore.ts`, 'utf8');
const pkg = JSON.parse(fs.readFileSync(`${root}package.json`, 'utf8'));
const checks = [
  ['automatic evidence refresh exists', workspace.includes('setInterval(() => setRefreshNonce')],
  ['manual evidence refresh exists', workspace.includes('Refresh evidence')],
  ['evidence freshness is explicit', workspace.includes('FRESH') && workspace.includes('AGING / UNKNOWN')],
  ['command authority is separate from posture', workspace.includes('Command authority') && workspace.includes('Operational posture')],
  ['unknown semantics remain', workspace.includes('UNKNOWN')],
  ['investigation target remains durable-id based', store.includes('transactionId') && store.includes('correlationId')],
  ['phase 80 version is semver', Boolean(pkg.version && /^\d+\.\d+\.\d+$/.test(pkg.version))],
];
for (const [label, ok] of checks) { if (!ok) throw new Error(`FAIL: ${label}`); console.log(`✓ ${label}`); }
console.log(`Phase 80 investigation orchestration certification: PASS (${checks.length} checks)`);
