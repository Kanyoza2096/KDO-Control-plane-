# P56 — Unified Workflow + Run Model

## Purpose

Converge KDO's existing workflow, workflow-run, task, execution, transaction and evidence concepts into one canonical operator-facing **Run Model**.

## Canonical contract

`kdo.run/v1`

A Run is a read-model identity for one observed process execution. It may reference:

- workflow
- parent run
- correlation
- transaction
- workspace
- trigger
- lifecycle status
- step summary
- receipt evidence
- verification evidence
- reconciliation evidence

## Authority boundary

The Run Model is projection-only.

```text
Operator
  ↓
Run Model projection
  ↓
KCPG / authoritative reads

Execution authority remains:
KCPG → ActionIntent → Action Kernel → durable execution → Connector → Provider → Receipt → Verification → Reconciliation
```

The Run Model cannot authorize, dispatch, schedule, cancel, retry, recover, certify, or declare completion.

## Truth rules

- Missing run identity is UNKNOWN; it is not synthesized as a real backend run.
- Backend status is lifecycle evidence, not final-state proof.
- `SUCCEEDED` does not imply provider receipt.
- Provider receipt does not imply verification.
- Verification does not imply reconciliation.
- Reconciliation evidence remains a separate state.
- Workspace identifiers are contextual and must agree with authoritative session/workspace context.

## Operator convergence

The former Workflow Runs surface is now the canonical Run Control surface. It normalizes supported workflow-history payloads into `kdo.run/v1` and exposes filters for lifecycle states while preserving the existing Workflows page for workflow definitions/status.

## Certification

P56 certification is implemented by `scripts/p56-unified-run-certify.mjs`.
