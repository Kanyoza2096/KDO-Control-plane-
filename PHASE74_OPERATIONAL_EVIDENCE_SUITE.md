# Phase 74 — Operational Evidence Suite

## Objective

Extend the Phase 73 evidence-first Command Center discipline into the main operational pages without introducing simulated telemetry.

## Changes

- Monitoring is now an authoritative infrastructure evidence cockpit backed by `GET /api/v1/monitoring/stats`.
- Monitoring session history is collected only from successful backend snapshots; no synthetic backfill is generated.
- Workflow Runs is now an execution ledger backed by `GET /api/v1/workflow/history` with observed/unknown semantics.
- Analytics now queries `GET /api/v1/analytics/performance` and renders backend records only.
- Analytics range selection changes the backend query key; it does not create local historical data.
- Guardian threat gauge no longer labels a zero-valued local default as a low-risk observation. A threat index is shown only when reported by the Guardian backend (or an already-observed non-zero store value).
- A reusable `EvidenceMetricGrid` establishes OBSERVED / DERIVED / UNKNOWN / ERROR labels.

## Truth rules

1. Backend absence is not success.
2. Empty collections are not zero.
3. A missing metric is rendered as `—` / UNKNOWN.
4. Session-local history is observational aggregation, not fabricated history.
5. UI animation never creates telemetry.
6. Command authority remains independent from organism operational posture.

## Validation

Static checks should confirm no known fabricated KPI literals have been reintroduced and that route drift remains zero. Full Vite/TypeScript build remains dependent on installed project dependencies.
