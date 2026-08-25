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
3. Settings → master token (= `MASTER_API_TOKEN`)  
4. Optional workspace ID, session-only token, experimental pages  
5. Confirm **TELEMETRY LINK UP** on the sync strip  
