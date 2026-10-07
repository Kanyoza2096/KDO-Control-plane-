import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const required = [
  'src/pages/Execution/index.tsx',
  'src/components/control-plane/ResourceShell.tsx',
  'src/components/control-plane/ResourceSection.tsx',
  'src/contracts/executionOperations.ts',
  'src/lib/apiClient.ts',
  'src/pages/registry.tsx',
];
let failed = 0;
function check(ok, label) { console.log(`${ok ? 'PASS' : 'FAIL'} ${label}`); if (!ok) failed++; }
for (const file of required) check(fs.existsSync(path.join(root, file)), `exists ${file}`);
const page = fs.readFileSync(path.join(root, 'src/pages/Execution/index.tsx'), 'utf8');
const registry = fs.readFileSync(path.join(root, 'src/pages/registry.tsx'), 'utf8');
const contract = fs.readFileSync(path.join(root, 'src/contracts/executionOperations.ts'), 'utf8');
check(/id: 'execution'/.test(registry), 'canonical execution resource is registered');
check(/executionoperations: 'execution'/.test(registry) && /executiondetail: 'execution'/.test(registry) && /executionevidence: 'execution'/.test(registry) && /executionledger: 'execution'/.test(registry), 'legacy execution IDs converge to canonical resource');
check(/legacy: true/.test(registry) && /!p\.legacy/.test(registry), 'legacy execution surfaces are hidden from primary navigation');
for (const tab of ['Overview','Intent','Governance','Timeline','Receipt','Verification','Reconciliation','Evidence','Actions','Certification']) check(page.includes(`label: '${tab}'`), `execution tab ${tab}`);
check(page.includes('getExecutionOperationsSources') && page.includes('getExecutionDetail') && page.includes('getOperatorInvestigation'), 'uses existing authoritative read APIs');
check(page.includes('No browser-side execution authority') && !page.includes('executeControlCommand('), 'browser execution authority is explicitly denied');
check(contract.includes("sourceAuthority: 'backend_observation'") && contract.includes('sideEffects: false'), 'execution contract remains observation-only');
check(page.includes('missing ≠ healthy'), 'missing truth is not converted to healthy');
check(!/fixed\s+bottom/.test(page), 'canonical execution resource has no fixed mobile navigation');
if (failed) process.exit(1);
console.log('P2 execution resource gate: PASS');
