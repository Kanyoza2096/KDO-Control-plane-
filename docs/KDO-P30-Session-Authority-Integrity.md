# KDO P30 — Session Authority Integrity

## Objective

Ensure browser state cannot survive or manufacture security context that should be authoritative to the KCPG session.

## Security invariants

1. `workspaceId` is never hydrated from browser storage.
2. Workspace changes require a successful KCPG session re-bind before the UI adopts the new workspace.
3. `operatorRole` is derived from the authenticated gateway session and defaults to `viewer` when absent.
4. `credentialScopes` are derived from the authenticated gateway session.
5. Logout/disconnected session state clears workspace, scopes, and role.
6. Gateway bearer/access credentials are not persisted in local/session storage.
7. Consequential command dispatch remains centralized through `runGovernedCommand()` / `runControlCommand()`.
8. Direct `api.executeControlCommand()` is an internal transport primitive, not a page-level authority path.
9. Workspace headers are transport context, not an authorization source; the gateway session remains authoritative.

## Changes

- Removed persisted `workspace_id` hydration and persistence from the Zustand security context.
- Kept workspace context in memory only after authoritative session confirmation.
- Removed the client-side `setOperatorRole()` mutator so pages cannot manufacture a role through the store API.
- Changed UI-only role fallbacks from `operator` to least-privilege `viewer`.
- Updated workspace/settings explanatory copy to reflect gateway-authoritative session binding.

## Validation

- P29 authorization-context regression: PASS.
- Workspace persistence scan: PASS; no browser read/write path remains for `workspace_id`.
- Token persistence scan: PASS; no token/access-token/refresh-token storage path found.
- Direct command transport scan: PASS; page components do not directly invoke `api.executeControlCommand()`.
- Python script compilation: PASS.
- ZIP integrity: PASS after packaging.

## Boundary statement

The Command Center is a projector/operator surface. It may display the current security context and request a governed operation, but it does not create authority by modifying browser state.
