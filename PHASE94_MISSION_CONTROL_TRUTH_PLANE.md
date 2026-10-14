# CCGW-6 — Mission Control Truth Plane

## Objective
Make Mission Control consume one explicit operational evidence contract rather than treating HTTP success as truth.

## Implemented
- `CommandCenterSituation/v2` is the gateway's canonical operational snapshot.
- Every source records `state`, `dataClass`, `authority`, `observedAt`, latency, and an evidence fingerprint when data exists.
- Upstream 401/403, 404, timeout/unreachable, and 5xx conditions remain distinguishable; missing truth is never converted to a healthy/empty value.
- The browser remains read-only for this plane. Consequential actions continue through the governed command path.
- Dashboard labels the canonical situation schema as v2.

## Boundary
`Gateway → backend authoritative reads → Mission Control evidence model → operator UI`

This is an operational read plane, not a second execution engine. It does not authorize, queue, publish, or retry consequential actions.

## Verification
Offline contract checks cover schema version, evidence metadata, canonical critical-health keys, and explicit unreachable semantics. Live certification still requires a deployed Gateway + Backend + real workspace session and observed upstream responses.
