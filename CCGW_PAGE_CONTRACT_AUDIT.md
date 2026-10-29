# CCGW-3 Page → Gateway → Backend Contract Audit

## Scope

Audit of the 60 Command Center page modules in this release, their network access paths, governed command references, and the Gateway/Backend contract surfaces.

## Findings

- 60 top-level Command Center page modules inspected.
- 238 TS/TSX page source files inspected.
- 96 page source files contain backend transport or governed command usage.
- Canonical governed command registry: 43 commands.
- Command Center ↔ Gateway command parity: PASS (43/43).
- Page-level governed command references: PASS; no page references an unregistered command.
- Four previously phantom UI commands were removed or replaced with truthful behavior:
  - `council.vote.cast`: UI no longer pretends the backend supports individual member voting.
  - `credentials.rotate`: removed until a real identity-provider contract exists.
  - `credentials.revoke`: removed until a real identity-provider contract exists.
  - `guardian.incident.neutralize`: replaced with the explicit `meta.incident.resolve` command mapped to the actual backend route.
- Gateway BFF no longer treats `control.admin` as a route-policy bypass.
- Shared control-plane password login is explicitly opt-in and disabled by default; production rejects it.
- Workspace session rebinding no longer refills missing identity scopes from gateway environment variables; scopes are derived from the authenticated role.

## Important remaining contract debt

The checked-in backend route manifest is stale relative to the current backend source. The frontend static route audit reports 39 apparent frontend/backend mismatches, but many are known current backend routes (for example autonomy, dreams, heartbeat, condition, content, guardian, predictions, pulse, and security surfaces) that are absent from the old 341-route manifest. Director routes are also intentionally served through the Gateway Director proxy and should not be compared as ordinary `/api/v1` backend routes.

Therefore the next contract task is **manifest regeneration from the authoritative backend application route graph**, not blindly adding or removing endpoints from the frontend.

## Architectural rule

A Command Center page is considered backend-bound only when its actual path can be traced through:

`Page → API/Command contract → Gateway → Backend route/Action Kernel → authoritative result`

A UI control with no executable backend contract must be labelled unavailable/observational or removed. It must not simulate a successful operational capability.
