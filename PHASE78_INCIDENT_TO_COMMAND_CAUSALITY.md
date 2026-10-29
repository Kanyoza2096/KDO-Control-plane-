# Phase 78 — Incident-to-Command Causality Evidence

## Objective
Turn the investigation workspace into an evidence-linked chronology from observed signal through explicit decision, governed command transaction, correlated events, and reconciliation.

## Evidence rule
KDO may link artifacts only when the backend supplies an explicit identifier: event ID, decision ID, command ID, transaction ID, or correlation ID. A correlation establishes association, not causation. The UI never invents a root cause from health, timing, status, or visual state.

## Chain
`SIGNAL → DECISION → COMMAND → CORRELATED EVENTS → VERIFICATION`

- **Signal:** the selected dashboard/incident evidence.
- **Decision:** loaded only when an explicit decision ID is present and the authoritative decision route returns evidence.
- **Command:** loaded from the durable KCPG transaction when command + transaction IDs exist.
- **Correlated events:** backend event records are filtered only by explicit event/command/transaction/correlation identifiers.
- **Verification:** remains the transaction reconciliation result; HTTP 2xx is never treated as completion.

## Failure semantics
- No linked decision → `UNKNOWN`
- No correlated event → `UNKNOWN`
- Transaction recovery failure → `UNKNOWN` / recovery error
- No reconciliation evidence → not verified
- Correlation without causal evidence → association only

## Scope
This phase upgrades KDO investigation UX. It does not fabricate causal inference and does not claim a runtime deployment is healthy. Full production validation still requires the live KCPG/Kanyoza stack and its real event, decision, transaction, and reconciliation records.
