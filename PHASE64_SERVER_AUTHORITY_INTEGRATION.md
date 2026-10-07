# Phase 64 — KDO/KCPG Server Authority Integration

KDO now treats KCPG as the authoritative source for Guardian state and autonomous command leases.

## Rule
KDO may display, request, and stage authority, but it cannot mint authority locally.

For L3/L4, KCPG issues a short-lived workspace-scoped lease. KDO must attach that lease to the command request; KCPG independently validates it.

## Emergency semantics
A server-side Guardian lock supersedes the browser's local Guardian state. KDO should surface the server lock as authoritative and stop presenting autonomous actuation as available.

## Evidence boundary
The browser remains defense-in-depth. The authoritative security boundary is KCPG + durable transaction state + correlated backend evidence.
