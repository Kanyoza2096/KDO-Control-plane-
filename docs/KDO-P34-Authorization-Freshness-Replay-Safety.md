# KDO P34 — Authorization Freshness & Replay Safety

## Objective

Consequential Command Center commands must never authorize from stale browser security context. The current gateway session is authoritative for authentication, workspace, role, and scopes.

## Invariants

1. `runControlCommand()` revalidates `/auth/session` immediately before dispatch.
2. The local projector is hydrated from that authoritative session before role/scope/workspace checks.
3. Workspace-required commands require the authoritative session workspace to be present and consistent.
4. Zustand persistence stores no workspace, role, or scope security context.
5. Legacy persisted `control-center-storage` security state is removed.
6. A failed session revalidation blocks dispatch.
7. Existing live KCPG command registration, risk, role, scope, lifecycle, freshness, and evidence checks remain mandatory.
8. Idempotency keys continue to be generated per dispatch and are passed to KCPG; the frontend never treats a prior acknowledgement as authorization for a later dispatch.

## Boundary

Browser UI → current gateway session → governed command checks → live KCPG command contract → KCPG/Action Kernel authority.

The frontend remains a projector/operator surface and does not become an authorization authority.
