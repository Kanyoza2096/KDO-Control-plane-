import fs from 'node:fs';
import path from 'node:path';
const root = process.cwd();
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const failures = [];
const required = [
  'src/contracts/truthDecisionReadiness.ts',
  'src/pages/TruthDecisionReadiness/index.tsx',
  'src/pages/registry.tsx',
  'P66_TRUTH_DECISION_READINESS.md',
  'src/contracts/truthAssembly.ts',
];
for (const file of required) if (!fs.existsSync(path.join(root, file))) failures.push(`missing:${file}`);
const contract = read('src/contracts/truthDecisionReadiness.ts');
const page = read('src/pages/TruthDecisionReadiness/index.tsx');
const registry = read('src/pages/registry.tsx');
const docs = read('P66_TRUTH_DECISION_READINESS.md');
for (const token of ['TRUTH_DECISION_READINESS_CONTRACT','DecisionReadiness','BlockingReason','TruthDecisionReadiness','actionEligibility','isDecisionReadyForGovernance','assembleDecisionReadiness']) if (!contract.includes(token)) failures.push(`contract:${token}`);
for (const token of ['Truth → Decision Readiness','Readiness ladder','Hard boundary','Readiness invariants']) if (!page.includes(token)) failures.push(`page:${token}`);
for (const token of ["id: 'truth-decision-readiness'", 'TruthDecisionReadinessPage']) if (!registry.includes(token)) failures.push(`registry:${token}`);
for (const token of ['P66','projection assessment','READY_TO_GOVERN','backend authorization']) if (!docs.includes(token)) failures.push(`docs:${token}`);
for (const forbidden of ['dispatch(', 'executeProvider', 'authorize(', 'actionEligibility: \'GRANTED\'', 'executionAuthority: \'ACTION_KERNEL\'']) if (contract.includes(forbidden)) failures.push(`authority:${forbidden}`);
for (const state of ['NOT_READY','READY_TO_OBSERVE','READY_TO_INVESTIGATE','READY_TO_GOVERN']) if (!contract.includes(`'${state}'`)) failures.push(`state:${state}`);
if (!contract.includes("actionEligibility: 'NOT_GRANTED_BY_COMMAND_CENTER'")) failures.push('boundary:action-eligibility');
if (!contract.includes("executionAuthority: 'NONE'")) failures.push('boundary:execution-authority');
if (page.includes('position: fixed') || page.includes('fixed bottom') || page.includes('fixed top')) failures.push('mobile:fixed-layout');
console.log(failures.length ? `P66 FAIL ${failures.length}\n${failures.join('\n')}` : 'P66 PASS 16/16');
if (failures.length) process.exit(1);
