# KDO Command Center P40 — Command Outcome Integrity

## Purpose

P40 closes a subtle security/operational correctness gap at the browser boundary:
loss or revocation of the operator session while a consequential command is
already in flight must **not** be interpreted as proof that the backend
operation failed.

## Contract

```text
Operator command
  ↓
Authoritative session revalidation
  ↓
Governed dispatch
  ↓
Durable transaction ID
  ↓
Realtime result / authoritative transaction reconciliation
  ↓
Verified | Failed | Uncertain
```

If the session disappears after dispatch, the browser preserves the known
transaction/correlation identifiers and reports **UNCERTAIN / PENDING** rather
than inventing a failure result. The transaction can subsequently be resolved
through the canonical evidence/reconciliation path.

## Approval integrity

Governed transaction approval now hydrates the local projector from the same
authoritative session used for the approval decision. Role, scope, workspace,
and command registration checks therefore operate on one session snapshot.

## Workspace integrity

Workspace-bound commands continue to reject caller-supplied workspace values
that disagree with the authoritative session. Durable transaction reads also
verify command, correlation, and workspace identity before accepting a result.

## Authority invariant

The Command Center remains a projector/operator surface. P40 does not add an
execution engine, authorization authority, transaction ledger, or reconciliation
authority. KCPG/backend authority remains canonical.

## Validation

- P40 command/session race audit: 9/9 PASS
- Python compileall for P40 audit scripts: PASS
- ZIP integrity: required before release

This is a source/contract hardening claim, not proof of a live production
session-revocation exercise against a running KCPG deployment.
