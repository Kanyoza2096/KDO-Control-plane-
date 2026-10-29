# KDO P18 — Operational State Truth Hardening

## Scope
P18 audits the cumulative P17 Command Center for places where UI state could imply a healthy/active operational condition without authoritative evidence.

## Changes

1. `src/types.ts`
   - `effectiveStatus()` no longer defaults an observed metric to `healthy` when the backend omitted an explicit status.
   - Missing status is now `unknown`; `none` source and null/undefined values remain `unknown`; stale observations remain `stale`.

2. `src/pages/Scheduler/index.tsx`
   - Scheduler mutations are not exposed by the current backend contract.
   - The UI no longer mutates local schedule state when the operator clicks Pause/Activate. It reports that the mutation is unavailable instead.

## Boundary preserved

Command Center remains a projector/operator surface. These changes add no execution authority, authorization authority, ledger, provider authority, or certification authority.

## Validation

- Source-level invariant checks: PASS
- Archive integrity: PASS
- Full TypeScript build: not claimed when dependencies are unavailable.
