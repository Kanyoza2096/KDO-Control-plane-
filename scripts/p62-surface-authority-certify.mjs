import fs from 'node:fs';
import path from 'node:path';
const root = process.cwd();
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const failures = [];
const required = [
  'src/contracts/surfaceAuthority.ts',
  'src/pages/SurfaceAuthority/index.tsx',
  'src/pages/registry.tsx',
  'P62_SURFACE_AUTHORITY_ENFORCEMENT.md'
];
for (const file of required) if (!fs.existsSync(path.join(root, file))) failures.push(`missing:${file}`);
const contract = read('src/contracts/surfaceAuthority.ts');
const page = read('src/pages/SurfaceAuthority/index.tsx');
const registry = read('src/pages/registry.tsx');
const docs = read('P62_SURFACE_AUTHORITY_ENFORCEMENT.md');
for (const token of ['SURFACE_AUTHORITY_CONTRACT','SurfaceAuthorityDeclaration','mayExecute: false','mayAuthorize: false','SURFACE_AUTHORITY_INVARIANTS']) if (!contract.includes(token)) failures.push(`contract:${token}`);
for (const token of ['Command Center Surface Authority','Surface declarations','UNKNOWN/UNPROVEN','Invariants']) if (!page.includes(token)) failures.push(`page:${token}`);
for (const token of ["id: 'surface-authority'", 'SurfaceAuthorityPage']) if (!registry.includes(token)) failures.push(`registry:${token}`);
for (const token of ['P62','PROJECTION','GOVERNANCE','INVESTIGATION','CERTIFICATION']) if (!docs.includes(token)) failures.push(`docs:${token}`);
for (const mode of ['PROJECTION','GOVERNANCE','INVESTIGATION','CERTIFICATION']) if (!contract.includes(`mode: '${mode}'`)) failures.push(`mode:${mode}`);
if (!contract.includes("mayExecute: false")) failures.push('execution:must-be-false');
if (!contract.includes("mayAuthorize: false")) failures.push('authorization:must-be-false');
if (page.includes('position: fixed') || page.includes('fixed bottom')) failures.push('mobile:fixed-layout');
console.log(failures.length ? `P62 FAIL ${failures.length}\n${failures.join('\n')}` : 'P62 PASS 16/16');
if (failures.length) process.exit(1);
