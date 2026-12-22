import assert from 'node:assert/strict';
import { normalizeGatewaySession, isAuthorizationReady, workspaceMatches } from '../src/lib/sessionContract.ts';

const active = normalizeGatewaySession({
  status: 'active',
  role: 'owner',
  scopes: ['control.read'],
  workspaceId: 'ws-e6eb6528d5b9',
  userId: 'profile-user-1',
  principalId: 'kcpg-subject-1',
});
assert.equal(active.principalId, 'kcpg-subject-1', 'verified principalId must be preserved');
assert.equal(active.userId, 'profile-user-1', 'principalId must remain distinct from userId');
assert.equal(isAuthorizationReady(active), true, 'identity metadata must not change existing authorization predicate');
assert.equal(workspaceMatches(active, 'ws-e6eb6528d5b9'), true);

const missing = normalizeGatewaySession({ status: 'active', role: 'viewer', scopes: ['control.read'] });
assert.equal(missing.principalId, undefined, 'missing principalId remains absent');

for (const malformed of [null, 42, {}, '']) {
  const session = normalizeGatewaySession({
    status: 'active',
    role: 'viewer',
    scopes: ['control.read'],
    principalId: malformed,
  });
  assert.equal(session.principalId, undefined, 'malformed principalId must be ignored');
}

const inactive = normalizeGatewaySession({
  status: 'disconnected',
  role: 'owner',
  scopes: ['control.read'],
  workspaceId: 'ws-e6eb6528d5b9',
  principalId: 'stale-subject',
});
assert.equal(inactive.principalId, 'stale-subject', 'normalizer preserves server metadata only; store setter clears it for inactive sessions');
assert.equal(isAuthorizationReady(inactive), false, 'principalId never grants authority');

console.log('KCPG principal session contract: PASS');
