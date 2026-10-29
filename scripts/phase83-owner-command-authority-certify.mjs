import fs from 'node:fs';
import assert from 'node:assert/strict';

const authority = fs.readFileSync(new URL('../src/lib/authorityState.ts', import.meta.url), 'utf8');
const commands = fs.readFileSync(new URL('../src/lib/controlPlaneCommands.ts', import.meta.url), 'utf8');
const app = fs.readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
const authorityBar = fs.readFileSync(new URL('../src/components/system/AuthorityStateBar.tsx', import.meta.url), 'utf8');
const pkg = JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const checks = [
  ['authority has an independent explicit command-authority field', /commandAuthority:\s*s\.authorized\s*\?\s*'AUTHORIZED'\s*:\s*'UNAUTHORIZED'/.test(authority)],
  ['dispatch readiness is modeled separately from authority', /export type DispatchReadiness/.test(authority) && /dispatchReadiness:\s*DispatchReadiness/.test(authority)],
  ['transport failure blocks dispatch without rewriting authority', /dispatchReadiness:\s*!s\.authorized\s*\?\s*'BLOCKED_AUTHORITY'\s*:\s*s\.rest\s*!==\s*'healthy'\s*\?\s*'BLOCKED_TRANSPORT'\s*:\s*'READY'/.test(authority)],
  ['organism health does not gate owner authority', /commandAuthority:\s*s\.authorized\s*\?\s*'AUTHORIZED'\s*:\s*'UNAUTHORIZED'/.test(authority) && !/commandAuthority:[^\n]*organism/.test(authority)],
  ['consequential command revalidates authoritative session', /api\.getSession\(\)/.test(commands) && /session\?\.status !== 'active'/.test(commands)],
  ['workspace binding is checked before command dispatch', /authoritative session has no workspace binding/.test(commands) && /command workspace does not match/.test(commands)],
  ['live gateway command registry remains authoritative', /api\.getControlCommands\(\)/.test(commands) && /KCPG has not registered this command/.test(commands)],
  ['command role and scope are enforced before dispatch', /roleRank\(role\) < roleRank\(def\.requiredRole\)/.test(commands) && /required control scope is not present/.test(commands)],
  ['application preserves unknown organism posture when runtime status is absent/unrecognized', /if \(!status\) return/.test(app) && /'unknown'/.test(app) && /not_born \/ unknown/.test(app)],
  ['owner cockpit displays dispatch readiness separately', /DISPATCH · \{authority\.dispatchReadiness\.replaceAll/.test(authorityBar)],
  ['phase 83 is included in release certification', pkg.scripts?.['test:p83'] === 'node scripts/phase83-owner-command-authority-certify.mjs'],
];
for (const [name, passed] of checks) {
  assert.ok(passed, `FAIL: ${name}`);
  console.log(`✓ ${name}`);
}
console.log(`P83 OWNER COMMAND AUTHORITY / RUNTIME TRUTH CERTIFICATION: PASS (${checks.length} checks)`);
console.log('Scope: static source/contract checks only; no live backend, browser, or production build claim.');
