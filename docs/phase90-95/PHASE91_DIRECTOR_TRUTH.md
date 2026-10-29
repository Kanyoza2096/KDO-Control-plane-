# Phase 91 — Director Truth and Freshness

Director card posture now distinguishes unavailable evidence from an observed empty result. The snapshot observation time is derived from source-provided timestamps only; browser request time is not presented as backend observation time. Missing diagnostics, decision feeds, or capability feeds remain UNKNOWN. If every source yields no payload, the hook exposes an error.

The change is statically certified; live endpoint semantics and browser behavior still require a configured KCPG environment.
