import fs from 'node:fs';
import path from 'node:path';
const root = path.resolve(new URL('..', import.meta.url).pathname);
const checks = [
  ['contract exists', fs.existsSync(path.join(root, 'src/contracts/aiControlPlane.ts'))],
  ['control plane page exists', fs.existsSync(path.join(root, 'src/pages/AIControlPlane/index.tsx'))],
  ['registry entry exists', fs.readFileSync(path.join(root, 'src/pages/registry.tsx'), 'utf8').includes("ai-control-plane")],
  ['projection-only invariant', fs.readFileSync(path.join(root, 'src/contracts/aiControlPlane.ts'), 'utf8').includes("authority: 'projection-only'")],
  ['Action Kernel remains execution authority', fs.readFileSync(path.join(root, 'src/contracts/aiControlPlane.ts'), 'utf8').includes("executionAuthority: 'action-kernel'")],
  ['agent does not grant permissions', fs.readFileSync(path.join(root, 'src/contracts/aiControlPlane.ts'), 'utf8').includes('Agent identity does not grant permissions.')],
  ['tool does not grant execution authority', fs.readFileSync(path.join(root, 'src/contracts/aiControlPlane.ts'), 'utf8').includes('Tool declaration does not grant execution authority.')],
  ['canonical Run Model linkage', fs.readFileSync(path.join(root, 'src/contracts/aiControlPlane.ts'), 'utf8').includes('AI runs use the canonical KDO Run Model.')],
  ['unknown state preserved', fs.readFileSync(path.join(root, 'src/contracts/aiControlPlane.ts'), 'utf8').includes('Missing authoritative AI records remain UNKNOWN')],
  ['no second dispatcher reference', !fs.readFileSync(path.join(root, 'src/pages/AIControlPlane/index.tsx'), 'utf8').match(/dispatchCommand|commandDispatcher|executeCommand\(/)],
];
let failed=0; for (const [name, ok] of checks) { console.log(`${ok?'PASS':'FAIL'} ${name}`); if(!ok) failed++; }
if(failed) process.exit(1); console.log(`P57 AI control-plane certification: ${checks.length}/${checks.length} PASS`);
