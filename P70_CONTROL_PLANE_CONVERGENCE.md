# P70 — Command Center Control-Plane Convergence

Status: IMPLEMENTED

P70 turns the P60–P69 architecture contracts into a shared Command Center vocabulary.

## Canonical boundary

Command Center remains a projector/operator surface. It has no authorization or execution authority.

## Shared context

`src/contracts/controlPlaneConvergence.ts` defines the `kdo.control-plane-convergence/v1` projection contract for:
- principal/session/workspace context
- truth state
- evidence references
- decision/governance references
- active run references
- explicit `authoritative: false`
- explicit `executionAuthority: NONE`

## Surface convergence

Mission, Governance, Investigation, Workforce, Knowledge, Certification and Operations are represented as one operator control-plane taxonomy.

## Certification

Static contract certification is provided by `scripts/p70-control-plane-convergence-certify.mjs`.
