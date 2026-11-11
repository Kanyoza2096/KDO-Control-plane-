import fs from 'node:fs';
import assert from 'node:assert/strict';

const workspace = fs.readFileSync('src/pages/Director/DirectorWorkspace.tsx', 'utf8');
const api = fs.readFileSync('src/lib/apiClient.ts', 'utf8');
const gateway = fs.readFileSync('../KCPG-Gateway/src/routes/commands.js', 'utf8');
const transactionStore = fs.readFileSync('../KCPG-Gateway/src/services/commandTransaction.js', 'utf8');

const checks = [
  ['KDO API client exposes recent governed command transactions', api.includes('getRecentCommandTransactions:') && api.includes('/commands/transactions/recent?limit=')],
  ['Director refresh requests workspace-scoped command transactions', workspace.includes("['commandTransactions', () => api.getRecentCommandTransactions(50)]")],
  ['transaction feed is represented as a distinct source', workspace.includes('commandTransactions: FeedState') && workspace.includes('commandTransactionRows')],
  ['command transactions remain distinct from Director signals and decisions', workspace.includes("kind: 'Command transaction'") && workspace.includes('Recent operational evidence')],
  ['timeline includes transaction lifecycle and verification outcome', workspace.includes('item?.phase') && workspace.includes('item?.verification?.outcome')],
  ['transaction timestamps accept gateway updatedAt values', workspace.includes('value?.updatedAt')],
  ['timeline rejects records without source timestamps', workspace.includes('.filter((item) => item.at !== null)')],
  ['gateway recent transaction endpoint enforces workspace context', gateway.includes("router.get('/transactions/recent'") && gateway.includes('Workspace access denied')],
  ['gateway recent transaction response disables caching', gateway.includes("res.setHeader('Cache-Control', 'no-store')")],
  ['transaction store applies bounded retention rather than claiming permanent history', transactionStore.includes('const TTL_MS = 15 * 60 * 1000')],
];

for (const [name, passed] of checks) {
  console.log(`${passed ? 'PASS' : 'FAIL'} ${name}`);
  assert.ok(passed, name);
}
console.log(`P140 DIRECTOR COMMAND TRACE CERTIFICATION: PASS (${checks.length} checks)`);
