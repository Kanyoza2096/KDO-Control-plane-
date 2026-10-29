# KDO P48 — KCPG Integration Boundary

## Purpose

P48 closes the browser-to-backend authority boundary before live production certification.

The certified browser path is:

```text
Command Center Browser
        ↓
   KCPG Gateway
        ↓
Private backend / Python services
        ↓
Action Kernel / authoritative services
```

The browser must not become a direct Python/backend client.

## Rules

1. All browser REST reads and governed commands use the KCPG REST base.
2. Authentication uses the KCPG control-login/session boundary with HttpOnly cookie credentials.
3. Workspace context is propagated as request context, but does not itself create authority.
4. Consequential commands carry an idempotency key and remain subject to KCPG authorization and backend authority.
5. Socket.IO uses authenticated credentials and filters workspace-scoped events.
6. A configured private Python backend origin is **not** an allowed browser destination.
7. The browser-side endpoint module exposes no Python-backend base at all.
8. KCPG HTTP acknowledgement is not execution completion; authoritative execution state remains backend-derived.

## Certification result

P48 static integration-boundary audit: **11/11 PASS**.

This proves source-level boundary invariants only. It does **not** prove that a deployed KCPG instance, backend, database, Action Kernel, provider, or live RLS policy is healthy. Those require live environment evidence.

## Remaining production proof

The next certification stage should exercise the deployed environment and verify:

- KCPG authentication/session establishment
- authoritative workspace binding
- role/scope authorization
- read-model freshness and provenance
- governed command acceptance/denial
- durable transaction creation
- execution lifecycle and receipts
- verification and reconciliation
- websocket workspace isolation
- 401/403/5xx behavior
- backend/database/RLS evidence

No frontend-only result may substitute for those live proofs.
