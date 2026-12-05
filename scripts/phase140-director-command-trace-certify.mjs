import fs from 'node:fs';
import assert from 'node:assert/strict';

const workspace = fs.readFileSync('src/pages/Director/DirectorWorkspace.tsx', 'utf8');
const api = fs.readFileSync('src/lib/apiClient.ts', 'utf8');

const checks = [
  ['KDO API client exposes recent governed command transactions', api.includes('getRecentCommandTransactions:') && api.includes('/commands/transactions/recent?')],
  ['Director refresh requests workspace-scoped command transactions', workspace.includes("['commandTransactions', () => api.getRecentCommandTransactions(50)]")],
  ['transaction feed is represented as a distinct source', workspace.includes('commandTransactions: FeedState') && workspace.includes('commandTransactionRows')],
  ['command transactions remain distinct from Director signals and decisions', workspace.includes("kind: 'Command transaction'") && workspace.includes('Recent operational evidence')],
  ['timeline includes transaction lifecycle and verification outcome', workspace.includes('item?.phase') && workspace.includes('item?.verification?.outcome')],
  ['transaction timestamps accept gateway updatedAt values', workspace.includes('value?.updatedAt')],
  ['timeline rejects records without source timestamps', workspace.includes('.filter((item) => item.at !== null)')],
  ['Director clearly discloses the bounded recent-transaction retention boundary', workspace.includes('bounded retention') && workspace.includes('durable Director cycle archive is not exposed')],
  ['timeline does not mislabel operational traces as Director cycle history', workspace.includes('not represented as Director cycle history')],
];

for (const [name, passed] of checks) {
  console.log(`${passed ? 'PASS' : 'FAIL'} ${name}`);
  assert.ok(passed, name);
}
console.log(`P140 DIRECTOR COMMAND TRACE CERTIFICATION: PASS (${checks.length} checks)`);
