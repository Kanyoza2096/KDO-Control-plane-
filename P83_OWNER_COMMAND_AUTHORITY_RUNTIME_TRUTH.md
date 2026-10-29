# P83 — Owner Command Authority & Runtime Truth Alignment

Release: `2.55.0`
Status: source changes and static contract certification implemented; production runtime certification pending.

## Objective
Keep the single owner’s authorization, organism operational posture, and KCPG dispatch readiness as distinct concepts. The owner’s authorization must not be downgraded merely because organism health is sick, stale, unknown, or unreachable. Dispatch still requires a reachable KCPG REST transport and authoritative backend validation.

## Implemented
- Added the explicit `DispatchReadiness` contract: `READY`, `BLOCKED_AUTHORITY`, or `BLOCKED_TRANSPORT`.
- Preserved `commandAuthority` as an authorization projection independent of organism health and telemetry.
- Kept the compatibility `commandReady` field derived from both authorization and healthy REST transport.
- Added a Phase 83 certification script covering the state model and pre-dispatch safeguards.
- Added Phase 83 to the release certification gates and aligned package/lock/metadata versions to `2.55.0`.

## Invariants
1. Organism health does not grant or revoke owner authorization.
2. Unknown or stale telemetry is never interpreted as healthy.
3. A cached owner authority projection is not enough to dispatch; the authoritative session must be active and workspace-bound.
4. KCPG's live command registry, role contract, scopes, and gateway-side enforcement remain mandatory.
5. Transport failure blocks dispatch without pretending the owner became unauthorized.
6. A successful dispatch acknowledgement is not proof that the requested operation completed; reconciliation and verification remain required.

## Verification boundary
`npm run test:p83` performs static source/contract assertions. It does not prove TypeScript compilation, production bundling, live KCPG behavior, WebSocket reconciliation, or durable backend outcomes. Those remain pending until a dependency-complete environment and reachable backend are available.
