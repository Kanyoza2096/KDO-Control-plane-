# P66 — Truth → Decision Readiness

## Purpose
P66 defines when an assembled Command Center truth situation is sufficiently complete to inform observation, investigation, or an operator governance decision.

## Contract
`kdo.truth-decision-readiness/v1`

## Boundary
Truth Assembly -> Decision Readiness -> operator experience.

Decision readiness is a projection assessment. It never grants authorization, action eligibility, execution authority, or provider mutation rights.

## Readiness states
- `NOT_READY`
- `READY_TO_OBSERVE`
- `READY_TO_INVESTIGATE`
- `READY_TO_GOVERN`

`READY_TO_GOVERN` means evidence is sufficient for an operator governance decision; it does **not** mean an action is authorized or executable.

## Hard invariants
- Unknown, stale, conflicted and unproven truth cannot silently become execution eligibility.
- Workspace/scope context is required for governance readiness.
- Required evidence must be satisfied for governance readiness.
- Backend authorization remains authoritative for consequential actions.
- Evaluation time never replaces source observation time.
- Command Center cannot mutate ActionIntent, Transaction, Provider or backend authorization state.

## Relationship to prior passes
- P63: claim provenance
- P64: evidence lineage
- P65: truth assembly
- P66: decision readiness over assembled truth
