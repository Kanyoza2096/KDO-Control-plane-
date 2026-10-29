# KDO P50 — Live Session & Authorization Integration Certification

## Purpose

P50 closes the browser-side session contract between Command Center and KCPG.
The frontend is a projector of the gateway session, not an authority that can
manufacture identity, role, scopes, or workspace membership.

## Contract

```text
KCPG /auth/control-login
        ↓
HttpOnly gateway session
        ↓
GET /auth/session
        ↓
normalizeGatewaySession()
        ↓
Command Center security projector
```

Workspace switching is also authoritative:

```text
POST /workspaces/:id/switch
        ↓
GET /auth/session
        ↓
exact workspace match
        ↓
adopt session projection
```

## Safety rules

- `status=active` comes only from KCPG.
- Unknown/malformed session status becomes `unknown`.
- Unknown roles are not promoted into a trusted role.
- Scopes are accepted only as a normalized array supplied by KCPG.
- Workspace activation requires an exact authoritative session match.
- Authorization readiness is distinct from authentication.
- Localhost endpoint exceptions are development-only.
- Browser transport remains cookie-based through KCPG.

## Important limitation

This pass certifies the Command Center integration contract and fail-closed
projection behavior. It does **not** claim live production KCPG, PostgreSQL/RLS,
Action Kernel, provider, receipt, verification, or reconciliation evidence.
Those require a connected deployment environment.
