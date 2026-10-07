# Phase 62 — Canonical Authority State Machine

## Objective

Replace scattered connectivity/live booleans with an explicit browser-side authority state machine. The UI must distinguish transport connectivity, authentication, workspace authorization, telemetry freshness, organism reachability, and command readiness.

## State model

`UNKNOWN → CONNECTING → CONNECTED → AUTHENTICATED → AUTHORIZED → OBSERVING → VERIFIED`

Failure conditions are explicit:

- `KCPG_UNREACHABLE`
- `WORKSPACE_UNAUTHORIZED`
- `TELEMETRY_STALE`
- `ORGANISM_UNREACHABLE`

`VERIFIED` is the only state that sets `commandReady=true`.

## Evidence rules

1. Socket connection does not prove authentication.
2. Socket connection does not prove REST health.
3. REST success does not prove organism health.
4. Generic realtime events do not prove organism health.
5. Telemetry is fresh only after a successful authoritative REST sample.
6. Organism health becomes verified only from an explicit organism health/status signal.
7. Command readiness requires verified authority state, not merely `isUsingLiveBackendData && wsConnected`.

## UI change

The authority bar now exposes layered truth:

- Authority state
- Workspace
- Scope count
- Realtime transport
- Organism state
- Telemetry freshness / failure reason

This prevents a single `LIVE` badge from implying more authority than the system has actually proven.

## Certification

`npm run test:transport` remains PASS after Phase 62. Full Vite/TypeScript certification still requires installation of project dependencies and the normal CI build/test pipeline.
