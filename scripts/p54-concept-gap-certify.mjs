import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const report = path.join(root, 'KDO_CONCEPT_GAP_AUDIT_P54.md');
const contract = path.join(root, 'src/lib/conceptCoverage.ts');

const checks = [
  ['audit report exists', fs.existsSync(report)],
  ['concept coverage contract exists', fs.existsSync(contract)],
  ['no second execution authority is introduced', !fs.readFileSync(contract, 'utf8').includes('executor')],
  ['coverage includes resource catalog', fs.readFileSync(contract, 'utf8').includes("resource-catalog")],
  ['coverage includes workflow run', fs.readFileSync(contract, 'utf8').includes("workflow-run")],
  ['coverage includes AI resource plane', fs.readFileSync(contract, 'utf8').includes("ai-resource-plane")],
  ['coverage includes MCP governance', fs.readFileSync(contract, 'utf8').includes("tool-mcp-governance")],
  ['coverage includes knowledge plane', fs.readFileSync(contract, 'utf8').includes("knowledge-plane")],
  ['coverage includes extension registry', fs.readFileSync(contract, 'utf8').includes("extension-registry")],
  ['coverage includes cross-resource investigation', fs.readFileSync(contract, 'utf8').includes("cross-resource-investigation")],
];

let failed = 0;
for (const [name, ok] of checks) {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`);
  if (!ok) failed++;
}
process.exitCode = failed ? 1 : 0;
