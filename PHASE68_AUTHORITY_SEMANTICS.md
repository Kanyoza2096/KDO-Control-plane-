# Phase 68 — Authority Semantics and Organism Verification

## Problem
The Command Center displayed `OBSERVING` whenever an authenticated workspace had not yet produced an explicit organism-health signal. This conflated operator authorization with command verification. An owner could therefore appear to have only observation authority even while authenticated, workspace-authorized, and receiving fresh telemetry.

## Contract
- **OPERATOR** = identity/role (`OWNER`, `OPERATOR`, `VIEWER`).
- **COMMAND AUTHORITY** = runtime safety state.
- `AUTHORIZED` means the operator/session/workspace is authorized and fresh telemetry exists, but organism command verification is not complete.
- `OBSERVING` means an actual degraded condition such as stale telemetry or unreachable organism.
- `VERIFIED` means authorized + fresh telemetry + explicit healthy organism evidence; only then is `commandReady=true`.

Role never bypasses the safety gate. Owner status is not itself proof that the organism is healthy.

## Organism evidence
KDO now samples `/organism/vitals` separately and only accepts explicit healthy/ready/operational status values as evidence for `VERIFIED`. An unknown payload does not become healthy by inference.
