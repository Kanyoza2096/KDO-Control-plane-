# Phase 72 — Mission Control Dashboard Transformation

## Objective
Replace the former dashboard composition of independent widgets with an evidence-first owner cockpit built on the canonical `CommandCenterSituation/v1` contract.

## Design laws
- The dashboard reads the canonical KCPG situation endpoint as its primary operational picture.
- No fabricated KPI, trend, health, workflow, integration, or topology value is introduced.
- Missing backend evidence renders `—`, `UNKNOWN`, or an explicit awaiting-evidence state.
- Command authority is displayed separately from operational posture.
- HTTP success is not presented as execution verification.
- Per-source provenance and latency remain visible for operator trust.
- The UI does not infer health from websocket connectivity.

## Main surface
The Mission Control page now provides:
1. Situation state and schema identity.
2. Command authority / operational posture / evidence coverage / snapshot age.
3. Backend-observed system, CPU, memory, and workflow evidence where supplied.
4. Authoritative topology presence with provenance.
5. Integration evidence without synthetic counts.
6. Source-level evidence matrix for critical and supporting upstreams.
7. Explicit unknown/failure semantics.

## Validation
- Phase 71 real-data integrity certification: PASS.
- Dashboard uses `GET /command-center/situation` through the existing governed API client.
- No new backend route was invented.
- Full TypeScript/Vite build remains environment-blocked when `node_modules` is absent; deployment CI must perform the authoritative compile/build.

## Next hardening
Phase 73 should add real historical/time-series visualization only where authoritative backend time-series endpoints exist, with source timestamps, freshness windows, and observed/derived/predicted labels.
