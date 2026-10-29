# P60 — KDO Canonical Master Architecture

## Purpose
P60 freezes the corrected master architecture for the Command Center projection layer. It does not create a second execution engine or authorization authority.

## Canonical request path
`Channel → Principal Resolution → Session Context → Intent → Intelligence → Run → Plan/Tasks/Decisions → ActionIntent → Governance → KCPG → Action Kernel → Typed Connector → Provider → Receipt → Verification/Reconciliation → Attributed Effect`

## Core decisions
- Intent is early: it is the structured expression of the actor's request and exists before planning.
- Run is first-class: it is the durable unit of intelligence execution and links plans, tasks, decisions, transactions, budgets and effects.
- Workflow is a container: it contains tasks, decisions, tool calls, direct actions and bounded sub-workflows. It is not a sibling action type.
- Attributed Effect is first-class: it is evidence-backed proof of a system effect and the stable join point for outcome correlation.
- Action Kernel owns logical retries, backoff, circuit-breaking, idempotency identity and transaction state. Connector owns provider-specific transport semantics.
- Connector taxonomy is extensible: SYNC, ASYNC_JOB, CALLBACK_EVENT, TRANSACTIONAL, BATCH, STREAMING and HUMAN_MEDIATED each require explicit receipt, verification and reconciliation semantics.
- Security is boundary-specific rather than a single opaque label.
- Operational telemetry is emitted continuously from every plane.
- Learning proposes changes; each target has an owner and a promotion gate.

## Authority invariant
> No intelligence object, knowledge record, tool, workflow, connector, model, agent, or Command Center UI is itself an execution authority.

## Truth invariant
Receipt ≠ verification. Verification ≠ reconciliation. Reconciliation ≠ Business Outcome. Attributed Effect proves a verified system effect; it does not establish causation of an independently observed business result.

## Principal failure
If Principal Resolution cannot identify the actor, the request terminates with a 401-class disposition and an audit event. It must never enter Intent or planning as an anonymous trusted principal.

## Mobile projection rule
This architecture page is a document-flow surface: no fixed mobile header/footer, no nested page scroll trap, and no fixed-height content region that prevents natural vertical scrolling.
