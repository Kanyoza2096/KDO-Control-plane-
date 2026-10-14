# Phase 76 — Evidence → Cause → Execution → Verification

## Objective
Turn Mission Control from a dashboard-only surface into an investigation entry point without manufacturing telemetry.

## Delivered
- Observed KPI cards, backend source rows, topology nodes, and recent events are clickable.
- Each click opens the existing Investigation Workspace with the observed target context.
- Target evidence preserves backend source path, state, HTTP status, latency, observation time, and bounded scalar facts when available.
- Investigation Workspace now exposes explicit **Evidence → Cause → Execution → Verification** stages.
- Cause remains UNKNOWN unless causal/decision evidence is actually supplied.
- Execution only appears when a target-linked governed command is actually present in frontend state.
- Verification explicitly rejects the false equivalence of HTTP 2xx and completed execution.
- Keyboard activation is supported for interactive evidence surfaces.

## Truth rules
1. No synthetic chart points, timestamps, health scores, or causal explanations are generated.
2. Missing target evidence remains UNKNOWN.
3. HTTP success is transport evidence, not execution completion.
4. Organism posture never becomes command authority.
5. Navigation into investigation does not grant authority or bypass Guardian/policy.

## Validation
Static validation checks were run after the changes. Full Vite/TypeScript production build remains dependent on installing the project's declared dependencies in a clean environment.
