# KDO Command Center P35 — Command Replay & Concurrency Safety

## Objective

Ensure repeated taps, double-clicks, and concurrent UI triggers do not create duplicate consequential dispatches in the same browser context, while preserving the backend as the authoritative concurrency/idempotency boundary.

## Controls

1. `runControlCommand()` maintains an in-memory in-flight set.
2. A second invocation of the same command is rejected while the first is unresolved.
3. Once the authoritative session is hydrated, the flight key is rebound to the command + authoritative workspace.
4. Cleanup occurs in `finally`, including failed, cancelled, uncertain, and successful paths.
5. KCPG continues to receive an `Idempotency-Key`; the frontend guard is explicitly not an authority boundary.
6. Pages do not call the low-level command transport directly.
7. Existing command lifecycle/reconciliation behavior is unchanged: HTTP acknowledgement is not completion.

## Boundary

The in-memory guard protects repeated actions in one browser context. It cannot establish cross-tab or cross-client uniqueness. Cross-tab, retry, and distributed duplicate prevention remain the responsibility of KCPG/backend idempotency and durable transaction semantics.

## Validation

`python scripts/p35-command-replay-audit.py` → **7/7 PASS**.

Full dependency-backed TypeScript compilation remains environment-dependent when `node_modules` is absent from the standalone archive.
