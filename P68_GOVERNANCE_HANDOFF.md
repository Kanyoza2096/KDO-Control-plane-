# P68 — Governance Handoff

## Purpose
P68 closes the boundary between the Command Center's **Operator Decision Context** and the platform's authoritative governance subsystem.

The Command Center can assemble and trace a handoff. It cannot authorize the decision, create executable ActionIntent state, approve a budget/exception, dispatch a provider, or declare execution complete.

## Contract
`kdo.governance-handoff/v1`

The handoff carries:
- handoff ID and decision/context IDs
- principal, session and workspace identity
- source observation time
- evidence and lineage references
- governance requirements and approval references
- risk classification
- authoritative receipt/correlation metadata when available
- authoritative resolution when returned by backend governance

## Boundary
```text
Truth Assembly
  ↓
Decision Readiness
  ↓
Operator Decision Context
  ↓
Governance Handoff
  ↓
Authoritative Backend Governance
  ↓
Authorization
  ↓
Action Kernel
  ↓
Connector / Provider
  ↓
Receipt → Verification → Reconciliation
```

A handoff receipt is **not** an authorization result. An authorization result is **not** execution completion.

## Handoff states
- `NOT_SUBMITTED`
- `READY_FOR_SUBMISSION`
- `SUBMITTED`
- `ACKNOWLEDGED`
- `REJECTED_BY_BOUNDARY`
- `AUTHORIZATION_PENDING`
- `RESOLVED`

Command Center resolution remains `NOT_RESOLVED_BY_COMMAND_CENTER`; an ALLOW/DENY/etc. value is authoritative only when supplied by the backend governance authority.

## Mobile behavior
The new surface uses ordinary document flow, responsive grids and no fixed top/bottom layout controls. It is intentionally readable on narrow screens without introducing another scroll container.

## Certification
P68 certification requires the contract, page, registry, documentation and P66/P67 regressions to remain present, while rejecting execution/authorization authority in the Command Center contract.
