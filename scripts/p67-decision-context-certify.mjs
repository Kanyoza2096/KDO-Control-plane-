import fs from 'node:fs';
import path from 'node:path';
const root = process.cwd();
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const failures = [];
const required = [
  'src/contracts/decisionContext.ts',
  'src/pages/DecisionContext/index.tsx',
  'src/pages/registry.tsx',
  'P67_DECISION_CONTEXT.md',
  'src/contracts/truthDecisionReadiness.ts',
  'src/contracts/truthAssembly.ts',
];
for (const file of required) if (!fs.existsSync(path.join(root, file))) failures.push(`missing:${file}`);
const contract = read('src/contracts/decisionContext.ts');
const page = read('src/pages/DecisionContext/index.tsx');
const registry = read('src/pages/registry.tsx');
const docs = read('P67_DECISION_CONTEXT.md');
for (const token of ['DECISION_CONTEXT_CONTRACT','DecisionContext','DecisionPrincipalContext','DecisionIntentContext','DecisionEvidenceContext','assembleDecisionContext']) if (!contract.includes(token)) failures.push(`contract:${token}`);
for (const token of ['Operator Decision Context','Context assembly','Governance handoff boundary','Context invariants']) if (!page.includes(token)) failures.push(`page:${token}`);
for (const token of ["id: 'decision-context'", 'DecisionContextPage']) if (!registry.includes(token)) failures.push(`registry:${token}`);
for (const token of ['P67','Truth Assembly','Decision Readiness','Decision Context','backend governance']) if (!docs.includes(token)) failures.push(`docs:${token}`);
for (const forbidden of ['dispatch(', 'executeProvider', 'authorize(', 'actionEligibility: \'GRANTED\'', 'executionAuthority: \'ACTION_KERNEL\'', 'authorizationDecision: \'AUTHORIZED\'']) if (contract.includes(forbidden)) failures.push(`authority:${forbidden}`);
for (const state of ['CONTEXT_INCOMPLETE','CONTEXT_READY','CONTEXT_BLOCKED']) if (!contract.includes(`'${state}'`)) failures.push(`status:${state}`);
for (const marker of ["authoritative: false", "authorizationDecision: 'NOT_EVALUATED_BY_COMMAND_CENTER'", "executionAuthority: 'NONE'"]) if (!contract.includes(marker)) failures.push(`boundary:${marker}`);
if (page.includes('position: fixed') || page.includes('fixed bottom') || page.includes('fixed top')) failures.push('mobile:fixed-layout');
console.log(failures.length ? `P67 FAIL ${failures.length}\n${failures.join('\n')}` : 'P67 PASS 16/16');
if (failures.length) process.exit(1);
