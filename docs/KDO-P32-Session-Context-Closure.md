# KDO P32 — Session Context Closure

## Objective

Close the remaining browser-side authority-context gap after P31 by making workspace changes hydrate the complete authoritative gateway session rather than mutating a client workspace field directly.

## Invariants

1. Workspace identity is authoritative only when confirmed by the gateway session.
2. A successful workspace switch hydrates role, scopes, workspace, and authentication state from `/auth/session`.
3. A failed workspace switch cannot alter security context.
4. Newly created workspaces are not locally promoted to the active security context without gateway confirmation.
5. Login does not accept or retain a browser-supplied workspace as authority; the gateway resolves the authenticated session context.
6. Browser storage cannot carry role, scope, workspace, bearer, access-token, or refresh-token authority across sessions.
7. Consequential mutations remain behind `runGovernedCommand()` / `runControlCommand()` and the live KCPG registry gate.

## Changes

- Removed the public `setWorkspaceId()` store mutator.
- Settings workspace changes now call `api.switchWorkspace()` and hydrate the returned authoritative session through `setCredentialSession()`.
- Workspace creation/activation follows the same complete-session hydration path.
- Removed the unused workspace selector from login so the UI cannot imply that a login-form workspace establishes authorization.
- Updated the P29 regression test to assert complete session hydration rather than a client-only workspace mutation.
- Updated page-contract audit handling for the three resilience commands that are intentionally local safety definitions pending generated registry publication; dispatch still requires live KCPG advertisement.

## Validation

- P29 authorization-context regression: PASS
- P30 session-authority regression: PASS (8/8)
- P30 authorization-context regression: PASS
- P28 governed mutation boundary: PASS
- Direct page mutation transport scan: PASS
- Browser credential persistence scan: PASS
- Client workspace mutator scan: PASS
- Page command contract audit: PASS

## Authority boundary

```text
Authenticated Gateway Session
        ↓
workspace + role + scopes
        ↓
Command Center projector
        ↓
runGovernedCommand / runControlCommand
        ↓
live KCPG command contract
        ↓
KCPG authority / Action Kernel
```

The Command Center does not become an authority by holding a workspace ID, role, or scope in client state.
