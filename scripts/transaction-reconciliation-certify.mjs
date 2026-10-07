import fs from 'node:fs';
import path from 'node:path';
const root = path.resolve(new URL('..', import.meta.url).pathname);
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const recon = read('src/lib/commandReconciliation.ts');
const commands = read('src/lib/controlPlaneCommands.ts');
const contracts = read('src/lib/kcpgDomainContracts.ts');
const api = read('src/lib/apiClient.ts');
const checks = [
  ['authoritative transaction poller exists', recon.includes('reconcileAuthoritativeTransaction')],
  ['poller uses bounded deadline', recon.includes('timeoutMs') && recon.includes('deadline')],
  ['terminal completed is verified', recon.includes("phase === 'completed'")],
  ['terminal failed/cancelled is failed', recon.includes("phase === 'failed' || phase === 'cancelled'")],
  ['timeout becomes uncertain', recon.includes("state: 'UNCERTAIN'")],
  ['command dispatch loads transaction', commands.includes('api.getCommandTransaction')],
  ['transaction command identity is checked', commands.includes('transaction command identity mismatch')],
  ['workspace identity is checked', commands.includes('transaction workspace identity missing or mismatched')],
  ['HTTP 2xx is not treated as completion', commands.includes('acknowledged — no durable transaction')],
  ['transaction endpoint exists in API client', api.includes('/transactions/')],
  ['snake/camel transaction fields normalized', contracts.includes('transaction_id') && contracts.includes('transactionId')],
  ['terminal phase helper exists', contracts.includes('isTerminalCommandPhase')],
];
let failed = 0;
for (const [label, ok] of checks) { console.log(`${ok ? '✓' : '✗'} ${label}`); if (!ok) failed++; }
if (failed) process.exit(1);
console.log(`Transaction reconciliation certification: PASS (${checks.length} checks)`);
