# Production hardening status

## Done

- [x] Pure projector (no fake metrics / seed lists)
- [x] Demo login & auto-auth removed
- [x] WebSocket auth not in query string
- [x] Typed live dashboard + guardian issue parsers
- [x] API client: Bearer + workspace + correlation ID
- [x] Error boundaries (root + active page)
- [x] Sync health strip
- [x] Lazy page registry with tiers
- [x] Experimental pages hidden in production (Settings override)
- [x] Global confirm + role gate on store mutations:
  - workflow toggle, cast vote, authorize, quarantine, neutralize,
    emergency SCRAM, toggle switch, recalibrate subsystem
- [x] Page-local confirms:
  - Meta heal / diagnose, circulation heal, community vote,
    API key delete, create post
- [x] Session-only token option
- [x] Live metrics history for Dashboard
- [x] `npm run test:contracts` smoke suite

## Still recommended

1. OpenAPI-generated TypeScript client from Kanyoza
2. Server-side RBAC (UI role remains a local operator aid)
3. Backend historical metrics API
4. Playwright E2E against a staging organism
5. Short-lived tokens / httpOnly session cookies

## Operator setup

1. `REMOTE_BACKEND_URL` → organism  
2. Supabase auth  
3. Settings → control-plane credential (= `CONTROL_PLANE_CREDENTIAL`)  
4. Optional workspace ID, session-only token, experimental pages  
5. Confirm **TELEMETRY LINK UP** on the sync strip  

## 2.16.3 production hardening

- Node is the single browser-facing Control Gateway for REST and WebSocket.
- Upstream credentials are accepted only for a one-time session exchange and retained server-side.
- Browser sessions use `HttpOnly` cookies; React does not persist privileged credentials in `localStorage` or `sessionStorage`.
- Gateway authorization is scope-based; dangerous commands require `control.admin` or a specific action scope.
- Correlation and workspace headers are propagated upstream.
- WebSocket authentication is gateway-mediated; the browser never sends the upstream credential.
- Production projector components never fabricate telemetry with random values.
- Experimental/demo pages remain explicitly separated from production navigation.
- `npm` is the canonical package manager; `package-lock.json` is the release lockfile.

Release gate:

```text
npm ci
npm run typecheck
npm run build
npm run test:contracts
```

All four must pass before release. A failed upstream dependency/build environment is a release blocker, not a reason to display simulated health.
