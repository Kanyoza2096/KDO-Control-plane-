import fs from 'node:fs';
import assert from 'node:assert/strict';

const store = fs.readFileSync('src/store/useStore.ts', 'utf8');
const commands = fs.readFileSync('src/lib/controlPlaneCommands.ts', 'utf8');
const session = fs.readFileSync('src/lib/sessionContract.ts', 'utf8');

const start = store.indexOf('setCredentialSession: (session) => {');
const end = store.indexOf('\n      },', start);
assert.ok(start >= 0 && end > start, 'setCredentialSession implementation must exist');
const setter = store.slice(start, end);

const checks = [
  ['authentication follows explicit active gateway status', /const authenticated = session\.status === 'active'/.test(setter)],
  ['roles are restricted to gateway roles and require an active session', /new Set\(\['viewer', 'operator', 'admin', 'owner'\]\)/.test(setter) && /const role = authenticated && validRoles\.has/.test(setter)],
  ['unknown role does not become owner', /operatorRole: role \|\| 'viewer'/.test(setter) && !/session\.role \|\| 'owner'/.test(setter)],
  ['missing scopes remain empty', /Array\.isArray\(session\.scopes\)/.test(setter) && !/\['\*',\s*'control\.admin'/.test(setter)],
  ['authorization requires active session, recognized role and scopes', /const authorized = authenticated && Boolean\(role\) && scopes\.length > 0/.test(setter)],
  ['workspace is never inherited or hard-coded during session hydration', /const workspaceId = authenticated && typeof session\.workspaceId === 'string'/.test(setter) && !/ws-e6eb6528d5b9/.test(setter)],
  ['inactive sessions clear authentication and workspace projection', /isAuthenticated: authenticated/.test(setter) && /workspaceId,/.test(setter)],
  ['authority state receives the computed authorization predicate', /authenticated,\s*authorized,/.test(setter)],
  ['command role hierarchy contains only gateway roles', /ROLE_RANK: Record<string, number> = \{ viewer: 10, operator: 20, admin: 30, owner: 40 \}/.test(commands) && !/species:\s*100/.test(commands)],
  ['session contract recognizes only gateway roles', /const ROLES = new Set<GatewayRole>\(\['viewer', 'operator', 'owner', 'admin'\]\)/.test(session)],
];

for (const [name, passed] of checks) {
  assert.ok(passed, `FAIL: ${name}`);
  console.log(`PASS — ${name}`);
}
console.log(`P126 AUTHORITY FAIL-CLOSED CERTIFICATION: PASS (${checks.length} static checks)`);
console.log('Scope: static source assertions; this does not replace gateway authorization tests or live security testing.');
