# KDO P36 — Session Credential Boundary

## Objective
Remove the remaining legacy browser access-token handoff from Command Center authentication.

## Required invariant

```text
Operator credentials
  ↓
KCPG /auth/control-login
  ↓
HttpOnly authoritative session
  ↓
/auth/session
  ↓
role + scopes + workspace
  ↓
Command Center projector
```

The browser must not receive, exchange, persist, or use a bearer access token as the Command Center session authority.

## P36 change
`LoginPage` no longer calls the legacy Supabase token exchange or posts `{ credential: accessToken }` to `/auth/session`. It authenticates through the Gateway `/auth/control-login` contract and then relies on `/auth/session` for authoritative context.

## Preserved boundaries
- Gateway remains the authentication authority.
- Role and scopes are server/session-derived.
- Workspace is server/session-derived.
- Command dispatch remains behind `runGovernedCommand()`.
- KCPG remains authoritative for command authorization and idempotency.

## Certification statement
This document certifies the source-level contract only. It does not claim live deployment or production authentication without runtime evidence.
