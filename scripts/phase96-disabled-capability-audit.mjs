import fs from 'node:fs';
import assert from 'node:assert/strict';
const required = [
  ['Scheduler creation is visibly contract-gated', 'src/pages/Scheduler/index.tsx', 'MUTATION CONTRACT UNAVAILABLE'],
  ['Task enqueue is visibly contract-gated', 'src/pages/Tasks/index.tsx', 'ENQUEUE CONTRACT UNAVAILABLE'],
  ['GitHub sync is not falsely represented as connected', 'src/pages/GitHubConnector/GitHubHeader.tsx', 'WEBHOOK STATE: UNKNOWN'],
  ['Clock sync absence is disclosed', 'src/pages/Director/HealthMetrics.tsx', 'Clock synchronization is not exposed'],
  ['Content queue action absence is disclosed', 'src/pages/ContentEngine/TopicCandidatesList.tsx', 'Queue mutation is not implemented'],
  ['Publishing dispatch absence is disclosed', 'src/pages/ContentEngine/PublishingQueueTable.tsx', 'Direct dispatch is not implemented'],
  ['Migration apply is guarded by runtime policy and confirmation', 'src/pages/PlatformIntegration/MigrationManager.tsx', 'confirmation!==`APPLY ${selected}`'],
];
for (const [label, file, needle] of required) {
  const source = fs.readFileSync(file, 'utf8');
  const ok = source.includes(needle);
  console.log(`${ok ? 'PASS' : 'FAIL'} ${label}`);
  assert.ok(ok, label);
}
console.log(`P96 DISABLED CAPABILITY AUDIT: PASS (${required.length} safety-boundary checks)`);
