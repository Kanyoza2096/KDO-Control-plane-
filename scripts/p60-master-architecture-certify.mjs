import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(process.cwd());
const required = [
  'src/contracts/masterArchitecture.ts',
  'src/pages/MasterArchitecture/index.tsx',
  'P60_MASTER_ARCHITECTURE.md',
];
const failures = [];
for (const file of required) if (!fs.existsSync(path.join(root, file))) failures.push(`missing ${file}`);
const contract = fs.readFileSync(path.join(root, 'src/contracts/masterArchitecture.ts'), 'utf8');
const page = fs.readFileSync(path.join(root, 'src/pages/MasterArchitecture/index.tsx'), 'utf8');
const doc = fs.readFileSync(path.join(root, 'P60_MASTER_ARCHITECTURE.md'), 'utf8');
const checks = [
  ['master contract', contract.includes("kdo.master-architecture/v1")],
  ['intent before intelligence', contract.includes("intentPosition: 'before-intelligence'")],
  ['first-class run', contract.includes('runIsFirstClass: true') && /interface RunRecord/.test(contract)],
  ['workflow container', contract.includes('workflowIsContainer: true') && /SUB_WORKFLOW/.test(contract)],
  ['bounded nesting', contract.includes('boundedWorkflowNesting: true') && /maxNestingDepth/.test(contract)],
  ['attributed effect object', /interface AttributedEffect/.test(contract) && /effectId/.test(contract) && /runId/.test(contract) && /transactionId/.test(contract)],
  ['kernel connector ownership', /kernelOwns/.test(contract) && /connectorOwns/.test(contract) && /logicalRetrySingleOwner/.test(contract)],
  ['extensible connector taxonomy', ['BATCH','STREAMING','HUMAN_MEDIATED'].every(x => contract.includes(`'${x}'`))],
  ['security boundary controls', ['principalResolution','sessionIntegrity','inputValidation','authorization','dataClassification','secretManagement','credentialIsolation','auditIntegrity','workspaceIsolation'].every(x => contract.includes(x))],
  ['learning review gates', /DEFAULT_LEARNING_GATES/.test(contract) && /Compliance \/ Governance Owner/.test(contract) && /API \/ Security Owner/.test(contract)],
  ['principal failure termination', contract.includes('TERMINATE_401_AND_AUDIT')],
  ['continuous telemetry', contract.includes('CONTINUOUS_FROM_EVERY_PLANE')],
  ['projection-only page', page.includes('Projection only') && page.includes('Action Kernel')],
  ['no low-level dispatcher', !/dispatchCommand\s*\(/.test(page) && !/commandDispatcher/.test(page)],
  ['mobile natural flow', !/position:\s*fixed|fixed\s+bottom|sticky/.test(page)],
  ['architecture documentation', doc.includes('Canonical request path') && doc.includes('Authority invariant') && doc.includes('Truth invariant')],
];
for (const [name, ok] of checks) console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`);
const passed = checks.filter(([, ok]) => ok).length;
console.log(`P60 master architecture certification: ${passed}/${checks.length} PASS`);
if (failures.length || passed !== checks.length) process.exit(1);
