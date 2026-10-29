# Phase 61 — KDO ↔ KCPG Authority-Path Hardening

## Objective

Make the browser command center truthful and deterministic when communicating with KCPG. The first pass targets the highest-risk integration defects found during the architecture review.

## Changes

1. **Fixed malformed TypeScript template interpolation** in `src/lib/apiClient.ts`.
   - correlation IDs
   - `/director` proxy URLs
   - normal REST endpoint URLs
   - gateway SLO query parameters

2. **Unified endpoint-policy enforcement across both browser REST clients.**
   `src/store/useStore.ts` now validates the final request target with the same `isAllowedKCPGUrl()` policy used by the dedicated API client.

3. **Stopped Socket.IO from claiming REST health.**
   A realtime connection no longer changes `restPolling` to healthy/active. REST health is updated only by actual REST telemetry success/failure.

4. **Stopped generic realtime events from claiming the entire backend is authoritative.**
   Only explicit system/organism health events refresh the global authoritative timestamp/live marker. A `command.result`, connection event, or unrelated domain event is not sufficient evidence that the organism is healthy.

5. **Added transport certification regression checks.**
   `npm run test:transport` checks the exact URL-corruption regression, dual-client policy enforcement, transport/truth separation, and representative URL construction cases.

## Why this matters

KDO has separate REST and Socket.IO channels. A healthy WebSocket proves only realtime transport/session establishment. It does not prove REST availability, KCPG upstream health, organism health, or fresh telemetry.

The command center therefore must derive `LIVE`/`VERIFIED` from authoritative evidence, not from transport connectivity alone.

## Next hardening gate

The next phase should introduce a canonical connection/authority state machine and a browser-to-organism diagnostic endpoint so operators can distinguish:

`REST transport → realtime transport → authentication → workspace authorization → KCPG health → organism reachability → telemetry freshness → command verification`.

## Certification status

This phase is source-level and deterministic certification. Full production certification still requires a running KCPG instance, authenticated workspace, live organism bridge, and failure-injection tests.
