# KDO Command Center vNext Phase 4 — Unified Execution Detail

## Objective
Rebase the Command Center's fragmented execution/evidence investigation flow onto the backend's canonical read-only execution-detail contract.

## Backend contract consumed
`GET /api/v1/command-center/executions/{execution_id}`

The UI treats the backend response as authoritative and does not reconstruct execution truth locally.

## Evidence chain
Intent → Governance → Action Kernel → Connector → Provider Receipt → Canonical Outcome → Verification → Reconciliation

Identity/correlation evidence is surfaced alongside the chain.

## Frontend changes
- Added `api.getExecutionDetail(executionId)` to the central API client.
- Added `Execution Detail` page to the central page registry.
- Added a unified mobile-friendly execution investigation surface.
- Added explicit state handling for AVAILABLE / REQUIRED / UNKNOWN evidence.
- Kept provider receipt, canonical outcome, verification, and business-success evidence separate.
- Added an authority-boundary panel showing that the surface is read-only and grants no action/reconciliation authority.
- Added `Open unified execution detail` from Execution Ledger rows when an execution identifier is present.
- Execution ID is transferred through session storage only as UI navigation state; authoritative data is fetched from the backend route.

## Safety / authority rules
- No provider mutation from the page.
- No blind retry.
- No UI-owned reconciliation.
- No inference of business success from provider/HTTP status.
- Missing evidence is rendered as `UNKNOWN`.
- Reconciliation-required state is preserved rather than collapsed into success/failure.

## Validation
The source was updated and inspected. Full TypeScript/build certification could not be completed in this environment because the dependency installation timed out and the resulting `node_modules` tree is incomplete; `tsc` therefore reports missing type-definition packages and Vite is unavailable. This is an environment/dependency validation limitation, not a claim of build success.

## Release posture
This is a Command Center UI integration against the previously established backend Phase 3 execution-detail contract. Live deployment, authenticated staging E2E, database/RLS verification, and real provider execution remain separate release gates.
