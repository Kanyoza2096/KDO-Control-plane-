import fs from 'node:fs';
import path from 'node:path';
const root = process.cwd();
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const failures = [];
const required = [
  'src/contracts/truthAssembly.ts',
  'src/pages/TruthAssembly/index.tsx',
  'src/pages/registry.tsx',
  'P65_TRUTH_ASSEMBLY.md',
  'scripts/p64-evidence-lineage-certify.mjs',
];
for (const file of required) if (!fs.existsSync(path.join(root, file))) failures.push(`missing:${file}`);
const contract = read('src/contracts/truthAssembly.ts');
const page = read('src/pages/TruthAssembly/index.tsx');
const registry = read('src/pages/registry.tsx');
const docs = read('P65_TRUTH_ASSEMBLY.md');
for (const token of ['TRUTH_ASSEMBLY_CONTRACT','TruthSource','TruthAssertion','TruthAssembly','TRUTH_STATE_PRECEDENCE','canAssertVerified']) if (!contract.includes(token)) failures.push(`contract:${token}`);
for (const token of ['Truth Assembly','Source boundaries','Conservative precedence','Assembly invariants']) if (!page.includes(token)) failures.push(`page:${token}`);
for (const token of ["id: 'truth-assembly'", 'TruthAssemblyPage']) if (!registry.includes(token)) failures.push(`registry:${token}`);
for (const token of ['P65','authoritative evidence','projection-only','CONFLICTED','observation timestamps']) if (!docs.includes(token)) failures.push(`docs:${token}`);
for (const forbidden of ['dispatch(', 'executeProvider', 'authorize(', 'CAUSES']) if (contract.includes(forbidden)) failures.push(`authority:${forbidden}`);
if (page.includes('position: fixed') || page.includes('fixed bottom') || page.includes('fixed top')) failures.push('mobile:fixed-layout');
if (!contract.includes("return 'UNKNOWN';")) failures.push('empty-source:unknown');
if (!contract.includes("'PROJECTION'")) failures.push('projection-source-boundary');
console.log(failures.length ? `P65 FAIL ${failures.length}\n${failures.join('\n')}` : 'P65 PASS 16/16');
if (failures.length) process.exit(1);
