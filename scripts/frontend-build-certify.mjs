import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const root = process.cwd();
const required = [
  ['vite', path.join(root, 'node_modules', '.bin', 'vite')],
  ['typescript', path.join(root, 'node_modules', '.bin', 'tsc')],
  ['esbuild', path.join(root, 'node_modules', '.bin', 'esbuild')],
];

const missing = required.filter(([, p]) => !fs.existsSync(p));
console.log(`Frontend dependency gate: ${missing.length ? 'BLOCKED' : 'READY'}`);
if (missing.length) {
  for (const [name, p] of missing) console.log(`MISSING ${name}: ${p}`);
  console.log('Install exact package-lock dependencies before claiming frontend typecheck/build certification.');
  process.exit(2);
}

for (const [label, command] of [['typecheck', 'npm run typecheck'], ['build', 'npm run build']]) {
  console.log(`=== ${label} ===`);
  const result = spawnSync(command, { cwd: root, shell: true, stdio: 'inherit' });
  if (result.status !== 0) {
    console.error(`FAIL ${label}: exit ${result.status}`);
    process.exit(result.status || 1);
  }
}
console.log('Frontend dependency, typecheck, and production build certification: PASS');
