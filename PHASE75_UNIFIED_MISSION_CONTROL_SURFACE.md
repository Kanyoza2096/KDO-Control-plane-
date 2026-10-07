# Phase 75 — Unified Mission Control Surface

## Objective
Unify the major KDO operational pages around one evidence-first visual contract without introducing synthetic telemetry.

## Changes
- Added `EvidencePageChrome`, a shared operational header for source, state, evidence and policy/auth context.
- Applied the shared surface to Monitoring, Analytics, Workflows, Organism Map/System Architecture, and Guardian.
- Preserved existing backend projections and unknown semantics.
- Dashboard values remain backend-derived; session history remains observation-only.
- Version advanced to `2.20.0`.

## Truth rules
- `LIVE` is only emitted when the page has a successful backend response.
- `ERROR` means the source request failed.
- `UNKNOWN` means evidence is not yet sufficient.
- No decorative value is presented as operational telemetry.
- Authority and operational posture remain separate concerns.

## Validation
Static certification must pass, followed by the existing route-drift and live-data certifications.
A production TypeScript/Vite build still requires installed dependencies and is not claimed here unless executed successfully.
