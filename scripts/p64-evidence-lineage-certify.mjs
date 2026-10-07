import fs from 'node:fs';
import path from 'node:path';
const root = process.cwd();
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const failures = [];
const required = [
  'src/contracts/evidenceLineage.ts',
  'src/pages/EvidenceLineage/index.tsx',
  'src/pages/registry.tsx',
  'P64_EVIDENCE_LINEAGE.md'
];
for (const file of required) if (!fs.existsSync(path.join(root, file))) failures.push(`missing:${file}`);
const contract = read('src/contracts/evidenceLineage.ts');
const page = read('src/pages/EvidenceLineage/index.tsx');
const registry = read('src/pages/registry.tsx');
const docs = read('P64_EVIDENCE_LINEAGE.md');
for (const token of ['EVIDENCE_LINEAGE_CONTRACT','EvidenceLineageGraph','ATTRIBUTED_EFFECT','BUSINESS_OUTCOME','CORRELATED_WITH']) if (!contract.includes(token)) failures.push(`contract:${token}`);
for (const token of ['Evidence Lineage','Canonical evidence chain','Lineage invariants','correlation']) if (!page.includes(token)) failures.push(`page:${token}`);
for (const token of ["id: 'evidence-lineage'", 'EvidenceLineagePage']) if (!registry.includes(token)) failures.push(`registry:${token}`);
for (const token of ['P64','Observation','Receipt','Verification','Reconciliation','correlation','Command Center']) if (!docs.includes(token)) failures.push(`docs:${token}`);
if (contract.includes('dispatch(') || contract.includes('executeProvider') || contract.includes('authorize(')) failures.push('contract:authority');
if (page.includes('position: fixed') || page.includes('fixed bottom')) failures.push('mobile:fixed-layout');
if (contract.includes("LineageRelation = 'CAUSES'")) failures.push('lineage:causation');
console.log(failures.length ? `P64 FAIL ${failures.length}\n${failures.join('\n')}` : 'P64 PASS 16/16');
if (failures.length) process.exit(1);
