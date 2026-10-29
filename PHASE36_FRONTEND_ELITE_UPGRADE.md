# KDO Phase 36 — Frontend Elite Control Surface Upgrade

## Objective
Make the KDO frontend truthful about authority, command lifecycle, workspace context, and realtime authentication while keeping the existing projector architecture.

## Implemented
- Frontend governed-command registry now mirrors the KCPG command allowlist: `autonomy.pause`, `publish.dry_run`, `director.hands`.
- Removed unsupported command-palette actions that could advertise backend capabilities not present in the authoritative gateway contract.
- Added `api.executeControlCommand()` with per-dispatch idempotency key.
- Added explicit command lifecycle presentation: acknowledged/verifying/completed/failed/uncertain/cancelled.
- Added always-visible Authority State Bar showing credential status, role, workspace, scopes, realtime state, and telemetry provenance.
- Added last-command authority status with transaction/correlation identifiers when supplied by the backend.
- Gateway session workspace is now projected into the frontend store rather than relying only on stale local storage.
- WebSocket client no longer treats arbitrary telemetry as proof of authentication; subscription and telemetry processing require explicit auth acknowledgement and an authentication timeout.
- Removed the direct unsupported SCRAM shortcut from the global navbar; dangerous actions must enter through the governed command surface.
- Added responsive and reduced-motion treatment for the new authority surfaces.

## Truth model
The UI intentionally distinguishes transport acknowledgement from verified completion. A successful HTTP response is not rendered as a verified state unless the backend explicitly supplies verification evidence.

## Verification limitation
The supplied archive has no installed npm dependencies, so a full Vite/TypeScript production build cannot be executed offline in this environment. Source-level consistency was checked and the implementation is packaged as an engineering phase, not falsely certified as live production-ready.
