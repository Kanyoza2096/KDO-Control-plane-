# UI-5 — Causal Investigation Plane

## Purpose
Promote the existing CCGW-11 causal investigation backend into the primary operator investigation surface.

## Runtime contract
The Command Center now calls:

`GET /command-center/investigations/correlation/:correlationId`

through the centralized Gateway API client. The response is workspace-scoped and reports:

- authoritative backend timeline events
- KCPG command transaction identity when present
- decision linkage when present
- Action Intent evidence and evidence state
- correlation identity

## Evidence discipline
The UI distinguishes `BACKEND BOUND`, `LOADING`, and `UNKNOWN`. It does not infer root cause from timing, health, UI state, or HTTP success.

## Operator chain
`SIGNAL → DECISION → COMMAND → TRANSACTION → EVENTS → ACTION EVIDENCE → VERIFICATION`

Every relationship is labelled as explicit/observed/unknown rather than silently promoted to causation.

## Verification
Source-level inspection completed. The extracted environment does not contain `node_modules`, so Vite/TypeScript compilation is not certified by this artifact run.
