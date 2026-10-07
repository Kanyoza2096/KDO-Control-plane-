# KDO P52 — Action Kernel Execution Certification

## Objective

Prove that the Command Center remains a governed operator surface and does not expose a second execution engine.

## Required path

`Operator → governed command pipeline → KCPG → ActionIntent → Action Kernel → durable execution → provider → receipt → verification → reconciliation`

## Frontend guarantees

- Pages/components cannot call the low-level command dispatcher directly.
- The low-level KCPG dispatcher is not exposed as an `api` object capability.
- Governed dispatch creates an intent identifier and idempotency key.
- The live KCPG command registry remains authoritative.
- Role, scope, workspace, lifecycle and evidence checks remain in the governed pipeline.
- A HTTP acknowledgement is not treated as completion.
- Transaction identity is reconciled against command, workspace and correlation identity.
- The browser contains no provider execution implementation.

## Certification limitation

This pass certifies the **Command Center execution boundary**, not a live Action Kernel deployment. Live proof still requires backend/KCPG evidence showing that the gateway command creates an authoritative ActionIntent and that the Action Kernel, outbox/worker and provider produce receipts and verification records.
