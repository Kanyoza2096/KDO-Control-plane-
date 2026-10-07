# Phase 80 — Operator Action Dashboard Integration

## Purpose

Expose the governed execution lifecycle directly in Mission Control without creating a second execution plane.

## Operator path

`Dashboard → Governed Action Desk → KCPG transaction → ActionIntent → Action Kernel → action_outbox → worker → provider → reconciliation`

## Dashboard capabilities

- Recent governed command transactions scoped to the active workspace.
- Live refresh of active execution state.
- Explicit approval queue for Action Kernel intents represented by KCPG transactions.
- Approval remains owner/admin gated by KCPG; the browser never calls the Action Kernel directly.
- Action Intent ID, risk, correlation and lifecycle are visible for operator investigation.
- Unknown/uncertain states remain visible instead of being rendered as success.
- Control-plane authority, execution substrate and verification are displayed as separate signals.

## Backend contract

`GET /commands/transactions/recent?limit=N`

Returns recent workspace-scoped KCPG transactions. The gateway owns authorization and the transaction index; the browser never reads Redis or Supabase directly.

## Safety

The dashboard is a projector. Approval is a KCPG mutation, not a frontend state change. The approval operation targets the exact command transaction and therefore the exact bound ActionIntent.

## Verification

- Backend Action Kernel/KCPG convergence tests: pass.
- Gateway Action Kernel bridge tests: pass.
- Gateway syntax checks: pass.
- Frontend dependency installation/typecheck remains environment-gated when npm dependencies are absent.
