# Phase 60 Release Candidate — TypeScript/Contract Repair

This release candidate addresses the TypeScript gate failures found before deployment.

## Repairs
- Vite 6 server import corrected to `createServer`.
- React 19 type packages added to devDependencies.
- CommandBar imports `ExecutableCommand` from its defining module.
- WebSocket hook exposes `isConnected` and a deterministic local telemetry pause toggle.
- Browser correlation ID generation no longer dereferences an unavailable global `crypto`.
- KCPG client methods added for the page contracts used by Condition, Content, Dreams, Heartbeat, Reflexes, Pulse and Guardian surfaces.
- Lockdown API accepts both boolean and named lockdown modes without changing the KCPG boundary.
- KCPG verification status normalization no longer uses an unsafe generic indexed access.
- Settings imports the KCPG API client explicitly.
- Realtime components use explicit React type imports where needed.

## Boundary rule
The frontend communicates with KCPG only. No direct browser-to-Python-organism connection is introduced by these repairs.

## Required local verification
After replacing the source, run `npm install` once to update the lockfile for the added React type packages, then use `npm ci` for subsequent reproducible installs.
