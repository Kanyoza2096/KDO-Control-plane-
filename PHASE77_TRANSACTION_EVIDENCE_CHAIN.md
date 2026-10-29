# Phase 77 — Transaction Evidence Chain

Mission Control now bridges investigation targets to KCPG durable command transactions when a real commandId + transactionId are present.

## Chain

Observed signal → target evidence → durable transaction → verification/reconciliation evidence.

The UI never treats HTTP success as execution completion and never infers cause from timing, health, or presentation state. Missing transaction, causal, or reconciliation evidence remains UNKNOWN.

## KCPG contract

Uses `GET /api/v1/commands/:id/transactions/:transactionId` with workspace-scoped authorization.

## Validation

Static source certification and JavaScript syntax checks are required. Full TypeScript/Vite production build remains environment-dependent when project dependencies are unavailable.
