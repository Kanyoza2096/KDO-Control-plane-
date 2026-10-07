# UI-3 — Operator Readiness Surface

## Purpose
Upgrade Mission Command from a telemetry dashboard into an operator-grade control surface without inventing health or execution state.

## Added
- Control-plane readiness matrix: authority, KCPG REST reachability, telemetry freshness, organism reachability.
- Explicit dispatch readiness state derived from canonical browser authority state.
- Live capacity telemetry for CPU, memory and disk using existing authoritative resource samples.
- Responsive mobile layout and reduced-motion handling.

## Truth rules
- No simulated health values are introduced.
- Authorization remains independent from organism health.
- Dispatch readiness requires authorization plus reachable KCPG REST transport.
- Unknown/stale/unreachable states remain visibly distinct from healthy.
- Capacity values render only when the existing live backend channel is authoritative.

## Verification
- Source change inspected directly.
- `node_modules` is absent in the supplied build environment, so full Vite/TypeScript certification is not claimed.
