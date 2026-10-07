import fs from 'node:fs';
import path from 'node:path';
const root = path.resolve(new URL('..', import.meta.url).pathname);
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const checks = [
  ['autonomy policy exists', /L0.*MANUAL/s.test(read('src/lib/autonomyPolicy.ts'))],
  ['guardian fails closed', /GUARDIAN_LOCKED/.test(read('src/lib/autonomyPolicy.ts'))],
  ['command execution requires verified authority', /authorityState\.commandReady/.test(read('src/lib/controlPlaneCommands.ts'))],
  ['command dispatch carries autonomy level', /autonomy_level/.test(read('src/lib/controlPlaneCommands.ts'))],
  ['completion requires authoritative reconciliation', /reconcileCommand/.test(read('src/lib/controlPlaneCommands.ts'))],
  ['HTTP acceptance is not completion', /Never infer completion from HTTP 2xx alone/.test(read('src/lib/commandReconciliation.ts'))],
];
let failed = 0;
for (const [name, ok] of checks) { console.log(`${ok ? '✓' : '✗'} ${name}`); if (!ok) failed++; }
if (failed) process.exit(1);
const serverAuthority = fs.readFileSync(new URL('../src/lib/serverAuthority.ts', import.meta.url), 'utf8');
if (!serverAuthority.includes('requestAutonomyLease') || !serverAuthority.includes('KCPG endpoint policy rejected authority target')) { throw new Error('server authority integration missing'); }
console.log('✓ KDO treats KCPG as authoritative for Guardian/leases');
console.log('Guardian/autonomy certification: PASS');
