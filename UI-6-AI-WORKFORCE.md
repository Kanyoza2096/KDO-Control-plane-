# UI-6 — AI Workforce Command Surface

## Purpose
Add a read-only operator surface for the governed AI workforce without inventing agent/team state or creating a second execution authority.

## Backend contracts consumed
- `GET /runtime/workforce-execution`
- `GET /runtime/autonomous-workforce-bridge`
- `GET /command-center/read-model`

## Truth rules
- No fabricated agent roster.
- No fabricated team/delegation state.
- No workforce mutation controls.
- `parallel_execution_plane` is treated as a safety invariant and is surfaced if violated.
- `certification=NOT_PROVEN` remains visible; runtime wiring is not provider certification.
- Unknown is not healthy and unavailable is not empty.

## Architecture
`Business Objective → Operating Layer → AI Workforce → Governance → Action Kernel → Durable Outbox → Connector/Provider → Reconciliation → Outcome`
