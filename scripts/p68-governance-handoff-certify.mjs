import fs from 'node:fs';
import path from 'node:path';
const root = process.cwd();
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const failures = [];
const required = [
  'src/contracts/governanceHandoff.ts',
  'src/pages/GovernanceHandoff/index.tsx',
  'src/pages/registry.tsx',
  'P68_GOVERNANCE_HANDOFF.md',
  'src/contracts/decisionContext.ts',
  'src/contracts/truthDecisionReadiness.ts',
  'P67_DECISION_CONTEXT.md',
];
for (const file of required) if (!fs.existsSync(path.join(root, file))) failures.push(`missing:${file}`);
const contract = read('src/contracts/governanceHandoff.ts');
const page = read('src/pages/GovernanceHandoff/index.tsx');
const registry = read('src/pages/registry.tsx');
const docs = read('P68_GOVERNANCE_HANDOFF.md');
for (const token of ['GOVERNANCE_HANDOFF_CONTRACT','GovernanceHandoffRequest','GovernanceHandoffReceipt','GovernanceHandoff','prepareGovernanceHandoff']) if (!contract.includes(token)) failures.push(`contract:${token}`);
for (const token of ['Governance Handoff','Canonical handoff','Hard boundary','Boundary invariants']) if (!page.includes(token)) failures.push(`page:${token}`);
for (const token of ["id: 'governance-handoff'", 'GovernanceHandoffPage']) if (!registry.includes(token)) failures.push(`registry:${token}`);
for (const token of ['P68','kdo.governance-handoff/v1','Authoritative Backend Governance','handoff receipt','Mobile behavior']) if (!docs.includes(token)) failures.push(`docs:${token}`);
for (const state of ['NOT_SUBMITTED','READY_FOR_SUBMISSION','SUBMITTED','ACKNOWLEDGED','REJECTED_BY_BOUNDARY','AUTHORIZATION_PENDING','RESOLVED']) if (!contract.includes(`'${state}'`)) failures.push(`state:${state}`);
for (const marker of ["commandCenterAuthority: 'NONE'", "authorizationAuthority: 'BACKEND_GOVERNANCE'", "executionAuthority: 'ACTION_KERNEL_OR_PLATFORM'", "resolution: 'NOT_RESOLVED_BY_COMMAND_CENTER'"]) if (!contract.includes(marker)) failures.push(`boundary:${marker}`);
for (const forbidden of ['authorize(', 'dispatch(', 'executeProvider', "resolution: 'ALLOW'", "authorizationDecision: 'AUTHORIZED'"]) if (contract.includes(forbidden)) failures.push(`authority:${forbidden}`);
if (page.includes('position: fixed') || page.includes('fixed bottom') || page.includes('fixed top')) failures.push('mobile:fixed-layout');
console.log(failures.length ? `P68 FAIL ${failures.length}\n${failures.join('\n')}` : 'P68 PASS 16/16');
if (failures.length) process.exit(1);
