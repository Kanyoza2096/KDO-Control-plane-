# KDO Command Center P33 — Governed Mutation Surface

P33 closes the remaining frontend mutation entry-point drift discovered after P32.

## Boundary

Consequential browser operations must converge on:

`Operator → runGovernedCommand → authority/session → role/scopes/workspace → live KCPG registry → lifecycle/evidence → KCPG → authoritative transaction → verification/reconciliation`

## Closed surfaces

- Business Activation: onboarding understand/plan/provision and workspace activation
- Reconciliation Desk: outbox reconciliation
- AI Engine / AI Chat: AI command dispatch

These pages no longer call low-level `api.*` command wrappers directly.

## Transitional command definitions

Some gateway commands are present in the KCPG transport but not yet present in the generated registry snapshot. P33 keeps explicit local definitions for those commands so they still pass through the same governed pipeline. **The live KCPG registry remains authoritative; an unadvertised command is blocked.**

## Important non-invariant

`api.executeControlCommand()` remains a low-level transport primitive used by the single governed dispatcher. It is not itself an authorization authority and should not be called directly by pages/components.
