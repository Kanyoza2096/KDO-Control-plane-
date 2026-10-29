import fs from 'node:fs';
import path from 'node:path';
const root = process.cwd();
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const failures = [];
const required = [
  'src/contracts/claimProvenance.ts',
  'src/pages/ClaimProvenance/index.tsx',
  'src/pages/registry.tsx',
  'P63_CLAIM_PROVENANCE.md'
];
for (const file of required) if (!fs.existsSync(path.join(root, file))) failures.push(`missing:${file}`);
const contract = read('src/contracts/claimProvenance.ts');
const page = read('src/pages/ClaimProvenance/index.tsx');
const registry = read('src/pages/registry.tsx');
const docs = read('P63_CLAIM_PROVENANCE.md');
for (const token of ['CLAIM_PROVENANCE_CONTRACT','ClaimProvenance','claimStateFromEvidence','CONFLICTED','STALE','UNPROVEN']) if (!contract.includes(token)) failures.push(`contract:${token}`);
for (const token of ['Claim Provenance','Claim examples','Provenance invariants','UNPROVEN']) if (!page.includes(token)) failures.push(`page:${token}`);
for (const token of ["id: 'claim-provenance'", 'ClaimProvenancePage']) if (!registry.includes(token)) failures.push(`registry:${token}`);
for (const token of ['P63','VERIFIED','CERTIFIED','correlation','Command Center']) if (!docs.includes(token)) failures.push(`docs:${token}`);
if (contract.includes('dispatch(') || contract.includes('executeProvider')) failures.push('contract:execution-authority');
if (page.includes('position: fixed') || page.includes('fixed bottom')) failures.push('mobile:fixed-layout');
console.log(failures.length ? `P63 FAIL ${failures.length}\n${failures.join('\n')}` : 'P63 PASS 16/16');
if (failures.length) process.exit(1);
