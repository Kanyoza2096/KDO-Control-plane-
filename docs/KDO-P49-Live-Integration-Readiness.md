# KDO P49 — Live Integration Readiness

P49 closes the remaining browser-side configuration boundary and defines the evidence contract required before KDO can claim live integration certification.

## Deployment-owned gateway endpoints

KCPG REST and WebSocket endpoints are deployment configuration. Operators can inspect them in Settings but cannot redirect the browser transport or persist alternate endpoints in browser storage.

Canonical browser path:

`Command Center → KCPG → private backend → Action Kernel → provider → receipt → verification → reconciliation`

## Live certification evidence

The frontend does not infer live certification from:

- HTTP 200/204 alone
- socket connectivity alone
- browser fetch time
- a non-empty response
- a configured endpoint

Required evidence boundaries are:

1. KCPG boundary
2. authenticated session
3. authorization decision
4. workspace isolation
5. Action Kernel execution
6. provider execution/receipt
7. authoritative verification
8. reconciliation

Missing or unverified evidence remains non-certified.
