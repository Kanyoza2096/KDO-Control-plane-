# P29 — Authorization Context Integrity

## Purpose
Prevent the browser from inventing or locally overriding security-sensitive operator context.

## Invariants
- Operator role is server/session authoritative; Settings never defaults or persists `owner` as a local authority claim.
- Workspace switching is accepted only after authoritative gateway session rebinding succeeds.
- A failed workspace rebind never falls back to a browser-only workspace identity.
- Governed commands continue to enforce server-side authorization; client checks remain fail-closed UX guards, not grants.

## Result
The Command Center cannot use a local role or failed workspace switch to make the UI appear more privileged or differently scoped than the authoritative session.
