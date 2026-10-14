# Phase 59 — Typed KCPG Domain Integration

## Scope
Frontend-only integration with the KCPG public control-plane contract. The Python organism remains behind KCPG and is never addressed by the browser.

## Delivered
- Typed KCPG command descriptors, command transactions, dispatch responses, event envelopes, resources and jobs.
- Canonical normalization for KCPG event envelopes, including correlation/workspace metadata nested under `data`.
- KCPG command and job adapters in one frontend domain module.
- KCPG public command/job API methods.
- Workspace filtering at the frontend event boundary when an authoritative workspace context exists.
- Truth Engine invariant: `stale` state is not mutation-authorized.
- Deterministic contract certification script.

## Architecture
`React UI → domain adapter → KCPG transport → KCPG → private organism bridge`

The browser does not call organism endpoints directly.

## Verification
Run:
`npm run test:kcpg-domain`

Then in a real KCPG staging environment:
1. list allowlisted commands;
2. dispatch a harmless command;
3. assert `acknowledged/verifying` until the correlated event arrives;
4. verify the event's workspace and correlation metadata;
5. fetch the resulting job/resource state from KCPG;
6. verify cross-workspace events are rejected by the frontend boundary and by KCPG.

## Release qualification
This phase is a contract integration milestone, not a production certification. Typecheck, build, browser E2E and staging execution remain required in CI.
