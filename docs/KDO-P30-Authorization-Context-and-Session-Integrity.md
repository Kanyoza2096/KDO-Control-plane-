# KDO P30 — Authorization Context & Session Integrity

## Objective

Prevent the Command Center browser from manufacturing or retaining security context that is not confirmed by the authoritative KCPG session.

## Changes

1. **Cookie-only gateway authentication**
   - Removed browser `localStorage` bearer-token reads from both API transports.
   - Removed App-level persistence of `session.token` / `gateway.token`.
   - Requests continue with `credentials: include` so the gateway session remains authoritative.

2. **Authoritative workspace switching**
   - Added `api.switchWorkspace(workspaceId)` using the KCPG `/workspaces/:id/switch` route.
   - The current workspace header is omitted for the switch request so an old context cannot veto or influence the target binding.
   - The client immediately re-reads `/auth/session` and requires `status=active` and an exact workspace match before updating browser state.
   - Settings, Security Connection, and workspace creation now use this path.

3. **Logout/session revocation cleanup**
   - A disconnected credential session now clears workspace, scopes, and role to least privilege.
   - Persisted workspace context is removed when the session is disconnected.

4. **No browser-only workspace promotion**
   - Failed workspace re-binding never updates the active workspace in the browser.

## Invariants

```text
Authoritative Gateway Session
  -> trusted identity
  -> trusted role + scopes
  -> authoritative workspace binding
  -> browser projection
```

The browser may display a workspace, but it cannot establish that workspace merely by writing local state.

## Validation

- Static privilege-context scan: PASS
- Direct page-level `executeControlCommand` scan: PASS (transport only)
- Direct page-level non-auth mutation scan: PASS
- Python compilation: PASS
- Archive integrity: required before release
