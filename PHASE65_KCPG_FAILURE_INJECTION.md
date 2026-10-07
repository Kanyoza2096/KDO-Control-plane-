# Phase 65 — KDO Failure-Injection Contract

KDO treats KCPG as the authoritative execution boundary.

During Phase 65 the frontend contract is:

- Guardian lock is authoritative at KCPG.
- L3/L4 commands require a short-lived KCPG lease.
- KDO must surface `GUARDIAN_FENCE_TRIPPED`, `COMMAND_LEASE_EXPIRED`, and `COMMAND_LEASE_NOT_ACTIVE` as blocked/uncertain authority states, never as successful execution.
- Cancellation during execution is a reconciliation state, not proof that an external action was cancelled.
- HTTP 2xx/202 acceptance never substitutes for authoritative completion evidence.
