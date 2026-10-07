import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const required = [
  'src/lib/kcpgDomainContracts.ts',
  'src/lib/kcpgDomain.ts',
  'src/lib/kcpgTransport.ts',
  'src/lib/apiClient.ts',
];
const failures = [];
for (const file of required) if (!fs.existsSync(path.join(root, file))) failures.push(`missing ${file}`);
const truth = fs.readFileSync(path.join(root, 'src/lib/frontendTruth.ts'), 'utf8');
if (truth.includes("state === 'stale';")) failures.push('stale state remains mutation-authorized');
const api = fs.readFileSync(path.join(root, 'src/lib/apiClient.ts'), 'utf8');
for (const token of ['getControlCommands', 'getJob:', 'getJobs:']) if (!api.includes(token)) failures.push(`missing ${token}`);
const transport = fs.readFileSync(path.join(root, 'src/lib/kcpgTransport.ts'), 'utf8');
if (!transport.includes('normalizeKCPGEvent')) failures.push('realtime transport does not use canonical event normalization');
console.log(`KCPG domain certification: ${failures.length ? 'FAIL' : 'PASS'}`);
for (const f of failures) console.error(` - ${f}`);
process.exitCode = failures.length ? 1 : 0;
