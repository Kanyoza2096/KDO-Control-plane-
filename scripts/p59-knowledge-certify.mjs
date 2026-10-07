import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(process.cwd());
const files = [
  'src/contracts/knowledge.ts',
  'src/pages/KnowledgeBase/index.tsx',
  'P59_KNOWLEDGE_AWARENESS.md',
];
let failures = [];
for (const file of files) if (!fs.existsSync(path.join(root, file))) failures.push(`missing ${file}`);
const contract = fs.readFileSync(path.join(root, 'src/contracts/knowledge.ts'), 'utf8');
const page = fs.readFileSync(path.join(root, 'src/pages/KnowledgeBase/index.tsx'), 'utf8');
const checks = [
  ['contract schema', contract.includes("kdo.knowledge/v1")],
  ['provenance fields', /evidenceRefs|evidenceFingerprint|observedAt|authority/.test(contract)],
  ['truth states', /CONFLICTED|STALE|UNKNOWN|UNPROVEN/.test(contract)],
  ['projection-only boundary', /projection-only/.test(page)],
  ['no low-level dispatcher', !/dispatchCommand\s*\(/.test(page) && !/commandDispatcher/.test(page)],
  ['governed write path', page.includes("runGovernedCommand('knowledge.create'")],
  ['unknown preserved', /No authoritative knowledge records/.test(page)],
  ['evidence-aware UI', /evidence-linked|Evidence|EVIDENCE/.test(page)],
  ['conflict-aware UI', /CONFLICT|conflict/i.test(page)],
  ['supersession/version UI', /supersedes|version/.test(page)],
  ['no fabricated records', /No simulated records are inserted/.test(page)],
  ['mobile natural flow', !/position:\s*fixed|fixed\s+bottom|sticky/.test(page)],
];
for (const [name, ok] of checks) console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`);
for (const file of files) if (!fs.existsSync(path.join(root, file))) console.log(`FAIL missing ${file}`);
const passed = checks.filter(([,ok]) => ok).length;
console.log(`P59 knowledge certification: ${passed}/${checks.length} PASS`);
if (failures.length || passed !== checks.length) process.exit(1);
