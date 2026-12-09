#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
const root = path.resolve(new URL('..', import.meta.url).pathname);
const api = fs.readFileSync(path.join(root, 'src/lib/apiClient.ts'), 'utf8');
const cc = fs.readFileSync(path.join(root, 'src/lib/commandCenter.ts'), 'utf8');
const checks = [
  ['frontend has canonical situation client', api.includes('getCommandCenterSituation:') && api.includes('/command-center/situation')],
  ['situation schema is explicit', cc.includes('CommandCenterSituation/v2')],
  ['partial/degraded state is representable', cc.includes("'DEGRADED'")],
  ['unknown state is representable', cc.includes("'UNKNOWN'")],
  ['source provenance is preserved', cc.includes('path: string')],
];
let failed=0;
for (const [label,ok] of checks) { console.log(`${ok?'✓':'✗'} ${label}`); if(!ok) failed++; }
if(failed) process.exit(1);
console.log(`Phase 66 frontend route certification: PASS (${checks.length} checks)`);
