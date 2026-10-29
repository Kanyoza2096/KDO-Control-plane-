# Phase 84 — Live Backend Command and Reconciliation Verification

Release: **2.56.0**

## Objective

Strengthen the evidence path between KDO and KCPG without bypassing the gateway or sending potentially mutating commands during certification. Phase 84 verifies that the source contract continues to require authoritative session revalidation, a live command registry, workspace/role/scope checks, idempotent governed dispatch, and explicit transaction evidence before declaring command completion.

## Implemented

- Added `test:p84` static contract certification and included it in the release certification gates.
- Added an optional **read-only** live probe for `GET /auth/session` and `GET /commands`.
- The live probe accepts `KDO_LIVE_KCPG_BASE` and optional `KDO_LIVE_KCPG_COOKIE` environment variables; credentials are never printed.
- The probe never sends a command, creates a transaction, approves an operation, or mutates backend state.
- It reports response status and safe response-shape metadata rather than dumping payloads or secrets.
- A successful HTTP response is not treated as proof of command completion. Existing reconciliation still requires authoritative transaction evidence.

## Run

```sh
npm run test:p84
```

Static checks run without a backend. To add a read-only live check in a trusted environment:

```sh
KDO_LIVE_KCPG_BASE="https://YOUR-GATEWAY/api/v1" npm run test:p84
```

If the gateway requires a session cookie, set `KDO_LIVE_KCPG_COOKIE` in the trusted shell or CI secret store. Do not commit credentials or place them in a report. The probe is read-only and only requests the session and command registry endpoints.

## Certification boundary

- Static source/contract certification is separate from live endpoint reachability.
- A live probe returning 200 verifies only the tested read endpoint response shape, not command execution, WebSocket delivery, durable transaction state, or post-command system state.
- If no live gateway is configured, live verification is explicitly `SKIPPED`, not `PASS`.
- Full end-to-end certification still requires an authorized test environment and a deliberately selected, safe, non-mutating or isolated test command with transaction and post-state verification.
