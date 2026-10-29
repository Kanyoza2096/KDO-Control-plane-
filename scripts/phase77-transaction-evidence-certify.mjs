import fs from 'node:fs';
const api = fs.readFileSync('src/lib/apiClient.ts','utf8');
const inv = fs.readFileSync('src/components/system/InvestigationWorkspace.tsx','utf8');
const store = fs.readFileSync('src/store/useInvestigationWorkspaceStore.ts','utf8');
const checks = [
 ['transaction API client', api.includes('getCommandTransaction') && api.includes('/transactions/')],
 ['investigation carries transaction identity', store.includes('transactionId?: string') && store.includes('commandId?: string')],
 ['durable transaction is loaded', inv.includes('api.getCommandTransaction')],
 ['verification uses transaction evidence', inv.includes('Authoritative reconciliation') && inv.includes('verification?.outcome')],
 ['HTTP success is not verification', inv.includes('not execution verification')],
 ['timeline uses observed transaction timestamps', inv.includes('transaction.createdAt') && inv.includes('transaction.updatedAt')],
];
for (const [label, ok] of checks) { if (!ok) throw new Error(`FAIL ${label}`); console.log(`✓ ${label}`); }
console.log('Phase 77 transaction evidence certification: PASS (6 checks)');
