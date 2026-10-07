# Phase 81 — Command Center Backend Contract Alignment

## Objective

Bring the operator Command Center into explicit alignment with the current KCPG + KDO backend architecture instead of treating each page as an independent UI/API island.

## Changes

### 1. Central page contract metadata

Added `src/lib/pageContractAlignment.ts` with a conservative classification for every registered page:

- `authoritative` — uses an authoritative command-center aggregate.
- `backend-bound` — reads through the centralized KCPG API client.
- `legacy-mutation` — backend reads are present, but one or more UI mutations still use a named API mutation and have not yet converged on KCPG + Action Kernel command governance.
- `unbound` — no direct API-client usage was detected in the page subtree; the page must not be assumed authoritative.

The classification is intentionally conservative. `backend-bound` is not equivalent to production-certified correctness.

### 2. Operator-wide contract visibility

`OperatorContextBar` now exposes the current page contract status on every page. Operators can immediately distinguish an authoritative page from a backend-bound page, legacy mutation surface, or unbound page.

### 3. Mission Control contract coverage

Added `BackendContractCoverage` to Mission Control. It enumerates the entire registered page surface and highlights legacy/unbound pages instead of hiding the coverage problem behind a healthy-looking shell.

### 4. Corrected frontend/backend contract defects

- Corrected the App bootstrap call from `/council/stats` to the canonical `/council/statistics` route.
- Added `api.queryMetrics()` so Prometheus Metrics no longer calls the generic `api.request()` escape hatch directly.
- Added a real `getTwitterProviderStatus()` implementation using the generic `/providers` backend catalog instead of a missing dedicated method.
- Added `getProviderCatalog()` for provider-aware pages.
- Corrected Settings' `supabaseEnabled` fallback from `value || true`, which could report Supabase as active even when the backend explicitly reported it disabled.

## Current alignment result

The UI now makes the remaining migration surface visible rather than implying that all pages are equally authoritative.

The next convergence wave should migrate the `legacy-mutation` pages from direct named mutations to KCPG command contracts and then map those commands to Action Kernel intents. The `unbound` pages require backend contract discovery before they can be treated as operationally authoritative.

## Governing invariant

No page should create an external side effect merely because a Python route exists. Business side effects must converge on:

`UI → KCPG authority → Action Intent → Action Kernel → outbox/worker → provider → verification → evidence`

## Validation

- All registered page IDs have alignment metadata.
- No duplicate page IDs detected.
- Frontend changes are isolated to the control-plane package; no backend runtime behavior was changed in this phase.
- Full frontend TypeScript compilation remains environment-dependent because the supplied package does not contain installed frontend dependencies. This is reported honestly rather than marked as a false pass.
