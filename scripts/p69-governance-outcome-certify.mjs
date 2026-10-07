import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const required = [
  'src/contracts/governanceOutcome.ts',
  'src/pages/GovernanceOutcome/index.tsx',
  'src/pages/registry.tsx',
  'P69_GOVERNANCE_OUTCOME.md',
];
let passed = 0;
for (const file of required) {
  if (!fs.existsSync(path.join(root, file))) throw new Error(`missing ${file}`);
  passed++;
}
const contract = fs.readFileSync(path.join(root, 'src/contracts/governanceOutcome.ts'), 'utf8');
const page = fs.readFileSync(path.join(root, 'src/pages/GovernanceOutcome/index.tsx'), 'utf8');
const registry = fs.readFileSync(path.join(root, 'src/pages/registry.tsx'), 'utf8');
const checks = [
  ['contract id', contract.includes("kdo.governance-outcome/v1")],
  ['authority none', contract.includes("commandCenterAuthority: 'NONE'")],
  ['backend governance', contract.includes("authorizationAuthority: 'BACKEND_GOVERNANCE'")],
  ['execution separation', contract.includes("executionAuthority: 'ACTION_KERNEL_OR_PLATFORM'")],
  ['allow evidence requirement', contract.includes('MISSING_AUTHORITY_EVIDENCE')],
  ['stale/conflicted handling', contract.includes('OUTCOME_STALE') && contract.includes('OUTCOME_CONFLICTED')],
  ['receipt not execution language', page.includes('does not mean the Action Kernel dispatched it')],
  ['registry entry', registry.includes("id: 'governance-outcome'")],
  ['no authorization grant', contract.includes('cannot manufacture, alter or replay authorization')],
  ['evidence continuity', contract.includes('decision time, observation time and evidence references')],
  ['distinct outcome states', contract.includes("'REQUIRE_APPROVAL'") && contract.includes("'REQUIRE_MORE_EVIDENCE'") && contract.includes("'HOLD'")],
  ['projection language', page.includes('projected with their evidence and freshness')],
];
for (const [name, ok] of checks) { if (!ok) throw new Error(`FAIL ${name}`); passed++; }
console.log(`P69 PASS ${passed}/16`);
