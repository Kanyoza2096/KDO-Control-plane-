# KDO Command Center vNext Phase 5 — Operator Investigation Model

## Objective
Connect Execution Detail to a single backend-owned investigation projection covering signal, governance, execution, connector evidence, correlated events, business outcome evidence, verification, and reconciliation.

## Backend contract consumed
`GET /api/v1/command-center/investigations/executions/{execution_id}`

The frontend treats this projection as authoritative and does not construct a root cause or second execution state machine.

## Evidence semantics
- Explicit identifiers establish association only.
- Missing evidence remains `UNKNOWN`.
- Business outcome observations and attributions remain separate evidence classes.
- Incident signals are derived from canonical execution operational state and are not incident records.
- Provider/connector evidence does not grant execution authority.
- Reconciliation authority remains backend-owned.
- Causal inference is explicitly disabled in the projection.

## Frontend changes
- Added `api.getOperatorInvestigation`.
- Extended Execution Detail with an Operator Investigation section.
- Shows signal, event association, connector evidence, business outcome evidence, identity links, and causality posture.
- Preserves mobile natural document flow; no new fixed or nested full-page scroll owner was introduced.

## Validation
Backend targeted validation: 14 tests passed, including the new investigation model, execution detail, platform control-plane contracts, and route-wiring audit.

Frontend source integration was inspected. Full frontend build certification remains a separate gate because the Phase 4 environment had incomplete dependencies.

## Authority boundary
The investigation surface is read-only. It cannot execute, retry, reconcile, approve, or infer causality.
