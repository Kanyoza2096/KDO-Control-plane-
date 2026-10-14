import fs from 'node:fs';
import path from 'node:path';
const root = path.resolve(new URL('..', import.meta.url).pathname);
const contract = fs.readFileSync(path.join(root, 'src/contracts/toolGovernance.ts'), 'utf8');
const page = fs.readFileSync(path.join(root, 'src/pages/ToolGovernance/index.tsx'), 'utf8');
const registry = fs.readFileSync(path.join(root, 'src/pages/registry.tsx'), 'utf8');
const checks = [
 ['contract exists', fs.existsSync(path.join(root, 'src/contracts/toolGovernance.ts'))],
 ['tool governance page exists', fs.existsSync(path.join(root, 'src/pages/ToolGovernance/index.tsx'))],
 ['registry entry exists', registry.includes("id: 'tool-governance'")],
 ['projection-only authority', contract.includes("authority: 'projection-only'")],
 ['Action Kernel remains execution authority', contract.includes("executionAuthority: 'action-kernel'")],
 ['MCP is not authorization', contract.includes('MCP transport is an interoperability mechanism, not an authorization boundary.')],
 ['registration does not grant execution', contract.includes('Tool registration does not grant execution authority.')],
 ['authorization remains separate', contract.includes('AI policy evaluation does not replace authoritative authorization.')],
 ['receipt not final proof', contract.includes('A tool receipt is evidence, not proof of final state.')],
 ['revocation fails closed', contract.includes('Revocation fails closed and prevents new consequential invocations.')],
 ['run/transaction evidence linkage', contract.includes('Tool invocation evidence is linked to the canonical Run/Transaction model when available.')],
 ['page has no dispatcher', !/dispatchCommand|commandDispatcher|executeCommand\(/.test(page)],
];
let failed=0; for (const [name, ok] of checks) { console.log(`${ok?'PASS':'FAIL'} ${name}`); if(!ok) failed++; }
if(failed) process.exit(1); console.log(`P58 tool governance certification: ${checks.length}/${checks.length} PASS`);
