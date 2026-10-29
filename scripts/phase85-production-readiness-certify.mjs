import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';

const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
const pkg = readJson('package.json');
const lock = readJson('package-lock.json');
const meta = readJson('metadata.json');
const release = fs.readFileSync('scripts/release-certification.mjs', 'utf8');
const checks = [
  ['package manifest, lockfile and metadata versions align', pkg.version === lock.version && pkg.version === lock.packages?.['']?.version && pkg.version === meta.version],
  ['release version remains valid after Phase 85 convergence', /^\d+\.\d+\.\d+$/.test(pkg.version) && pkg.version === meta.version],
  ['production build script runs frontend and server bundles', /vite build/.test(pkg.scripts?.build || '') && /esbuild server\.ts/.test(pkg.scripts?.build || '')],
  ['typecheck script exists and does not silently skip', pkg.scripts?.typecheck === 'tsc --noEmit'],
  ['performance budget gate exists', typeof pkg.scripts?.['perf:budget'] === 'string' && fs.existsSync('scripts/performance-budget.mjs')],
  ['release certification includes phase 85', release.includes("'test:p85'")],
  ['release gate keeps build and typecheck as independent requirements', /'typecheck', 'build'/.test(release)],
  ['lockfile v3 has root package metadata', lock.lockfileVersion === 3 && lock.packages?.['']?.name === pkg.name],
  ['required source and configuration files exist', ['src/App.tsx', 'server.ts', 'vite.config.ts', 'tsconfig.json'].every(fs.existsSync)],
  ['phase 84 read-only backend probe remains opt-in', fs.readFileSync('scripts/phase84-live-command-reconciliation-certify.mjs', 'utf8').includes('LIVE BACKEND PROBE: SKIPPED')],
];
for (const [name, passed] of checks) {
  assert.ok(passed, `FAIL: ${name}`);
  console.log(`✓ ${name}`);
}
console.log(`P85 STATIC READINESS CERTIFICATION: PASS (${checks.length} checks)`);

const requiredBins = ['vite', 'tsc', 'esbuild'].map((bin) => ({ bin, path: path.join('node_modules', '.bin', bin) }));
const missing = requiredBins.filter(({ path: binPath }) => !fs.existsSync(binPath));
if (missing.length) {
  console.log(`BUILD READINESS: BLOCKED (missing local executables: ${missing.map((x) => x.bin).join(', ')}).`);
  console.log('TypeScript, production bundle and performance budget are NOT certified by this script. Restore dependencies and run the release gates in CI or a network-enabled environment.');
} else {
  console.log('Build executables are present. Running typecheck and production build as separate gates.');
  for (const gate of ['typecheck', 'build']) {
    try {
      execFileSync('npm', ['run', gate], { stdio: 'inherit' });
      console.log(`${gate.toUpperCase()}: PASS`);
    } catch {
      console.error(`${gate.toUpperCase()}: FAIL`);
      process.exitCode = 1;
    }
  }
}
