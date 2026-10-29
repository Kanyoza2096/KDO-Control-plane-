# KDO Command Center P17 — Operational Truth Hardening

## Purpose
Remove remaining UI-generated claims that could be mistaken for authoritative runtime state.

## Changes
- Heartbeat service endpoints are now read from backend-provided endpoint/address/url fields. The UI no longer constructs an internal gRPC address from a service identifier.
- Heartbeat status preserves `responding`, `slow`, and `unknown` rather than converting every non-responding state into `slow`.
- Heartbeat last-beat display uses an authoritative timestamp/field instead of treating latency milliseconds as elapsed time.
- AI Engine inference prompt starts empty rather than presenting a fabricated RFC scenario as if it were an operational task.

## Boundary
These changes do not create execution authority, authorization authority, provider authority, or a second read model. The Command Center remains a projector/operator surface.

## Validation
- Source audit executed against 243 TSX page files.
- ZIP integrity verified after packaging.
- Full TypeScript build is not claimed when dependencies are unavailable in the archive.
