# P67 — Operator Decision Context

## Purpose

P67 adds a canonical **Operator Decision Context** projection to the Command Center. It packages principal/session context, intent/goal context, truth evidence and lineage, readiness, risk, budget references, approvals and blockers into one evidence-linked handoff object.

The object is a **projection/handoff package**, not a second authority.

## Flow

```text
Truth Assembly
  ↓
Decision Readiness
  ↓
Decision Context
  ↓
Authoritative backend governance
  ↓
Canonical execution path (only if independently authorized)
```

The Command Center can prepare and explain the context. The backend remains responsible for the actual authorization decision and execution authority.

## Contract

`kdo.decision-context/v1`

The contract explicitly carries:
- principal ID and trusted session ID when available
- workspace context
- role and capability references
- intent ID, goal, action type and target
- truth state, evidence references and lineage references
- source observation time and optional freshness
- decision readiness
- risk classification
- budget and approval references
- blockers and requirements
- assembly/evaluation time

## Status

- `CONTEXT_INCOMPLETE` — useful context exists but the governance handoff is not complete.
- `CONTEXT_READY` — context is complete enough to hand to authoritative governance.
- `CONTEXT_BLOCKED` — required identity, workspace, evidence or truth conditions are missing/unsafe.

`CONTEXT_READY` does **not** mean authorized, approved or executable.

## Hard boundaries

1. Decision Context cannot authorize an operation.
2. Decision Context cannot create or mutate executable ActionIntent state.
3. Decision Context cannot mutate transactions or provider state.
4. Decision Context cannot dispatch a provider.
5. Budget and approval references describe requirements; they do not grant approval.
6. `assembledAt` never substitutes for source observation time.
7. Unknown, unproven, stale and conflicted evidence remain explicit.
8. Principal and session are carried explicitly; authority is never inferred from the request alone.

## Mobile / UI boundary

The new page is a normal document-flow surface. It does not introduce fixed top navigation, fixed bottom controls, or nested fixed-height scrolling.

## Certification

P67 certification checks the contract, page, registry integration, architecture documentation, explicit non-authority markers, and mobile fixed-layout guard.

P66 remains a regression dependency; this pass does not remove or weaken the Truth → Decision Readiness boundary.
