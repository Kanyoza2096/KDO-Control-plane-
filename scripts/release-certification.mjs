import { existsSync, readFileSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const failures = [];
const checks = [];

function check(name, condition, detail) {
  checks.push({ name, passed: Boolean(condition), detail });
  if (!condition) failures.push(`${name}: ${detail}`);
}

check('package manifest', existsSync('package.json'), 'package.json must exist');
check('TypeScript configuration', existsSync('tsconfig.json'), 'tsconfig.json must exist');
check('Vite configuration', existsSync('vite.config.ts'), 'vite.config.ts must exist');
check('source tree', existsSync('src/App.tsx'), 'src/App.tsx must exist');
check('performance gate', existsSync('scripts/performance-budget.mjs'), 'performance budget script missing');
check('chaos gate', existsSync('scripts/chaos-e2e.mjs'), 'chaos test script missing');

const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
for (const script of ['build', 'typecheck', 'perf:budget', 'test:chaos', 'test:auth', 'test:contracts', 'test:kcpg-domain', 'test:governed-mutations']) {
  check(`npm script: ${script}`, Boolean(pkg.scripts?.[script]), `missing ${script}`);
}

const requiredDocs = [
  'PHASE49_FRONTEND_SECURITY_HARDENING.md',
  'PHASE50_ACCESSIBILITY_HUMAN_FACTORS.md',
  'PHASE51_SEARCH_COMMAND_NAVIGATION.md',
  'PHASE52_OFFLINE_RECOVERY.md',
  'PHASE53_PERFORMANCE_CERTIFICATION.md',
  'PHASE54_E2E_CHAOS_TESTING.md',
];

for (const file of requiredDocs) {
  check(`phase evidence: ${file}`, existsSync(file), 'phase evidence is missing');
}

check(
  'production secret discipline',
  !existsSync('.env') || !readFileSync('.env', 'utf8').match(/(PASSWORD|SECRET|PRIVATE_KEY|ACCESS_TOKEN)\s*=/i),
  '.env appears to contain credential assignments; secrets must not be committed',
);

const gates = ['typecheck', 'build', 'test:auth', 'test:contracts', 'test:kcpg-domain', 'test:governed-mutations', 'test:chaos', 'perf:budget'];
for (const gate of gates) {
  if (!pkg.scripts?.[gate]) { check(`gate: ${gate}`, false, 'required release gate missing'); continue; }
  try {
    execFileSync('npm', ['run', gate], { stdio: 'inherit' });
    check(`gate: ${gate}`, true, 'passed');
  } catch {
    check(`gate: ${gate}`, false, `${gate} failed`);
  }
}

const result = {
  certification: failures.length === 0 ? 'PASS' : 'FAIL',
  checks,
  failures,
  generatedAt: new Date().toISOString(),
};

console.log(JSON.stringify(result, null, 2));

if (failures.length > 0) process.exit(1);
