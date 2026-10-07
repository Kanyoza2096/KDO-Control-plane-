import fs from 'node:fs';
import path from 'node:path';
const root = path.resolve(new URL('..', import.meta.url).pathname);
const required = [
  'src/contracts/controlPlaneConvergence.ts',
  'src/pages/ControlPlaneConvergence/index.tsx',
  'P70_CONTROL_PLANE_CONVERGENCE.md',
];
for (const rel of required) if (!fs.existsSync(path.join(root, rel))) throw new Error(`missing ${rel}`);
const contract = fs.readFileSync(path.join(root, required[0]), 'utf8');
for (const token of ['kdo.control-plane-convergence/v1', 'authoritative: false', "executionAuthority: 'NONE'", 'CONTROL_PLANE_CHAIN']) if (!contract.includes(token)) throw new Error(`missing contract invariant: ${token}`);
console.log('P70 CONTROL PLANE CONVERGENCE: PASS');
console.log('4/4 invariants satisfied');
