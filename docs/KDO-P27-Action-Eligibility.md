# KDO P27 — Action Eligibility Hardening

Consequential command eligibility is now evaluated from the combination of:

1. current KCPG command registration;
2. current role and scopes;
3. required workspace context;
4. live lifecycle metadata when KCPG exposes it; and
5. evidence freshness when KCPG exposes an observation timestamp.

If optional lifecycle/evidence metadata is absent, the browser treats it as UNKNOWN rather than promoting it to ACTIVE or CERTIFIED. If metadata is present and says a command is degraded, revoked, not bound, or stale, dispatch is blocked.

Server-side authorization remains authoritative. This is a client safety preflight; it cannot grant permission that KCPG has not granted.
