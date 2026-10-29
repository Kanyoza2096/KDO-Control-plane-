# KDO Command Center + Gateway — Elite Enterprise Upgrade Plan

## Mission

Turn Command Center into a true system-owner/operator control plane and Gateway into a strict, identity-aware platform boundary. The objective is not more screens; it is authoritative control, complete contracts, explainable operations, strong security, and production evidence.

## Non-negotiable architecture

```text
OWNER / OPERATOR
      |
      v
COMMAND CENTER  -- owner/operator control plane; projection + intent
      |
      | authenticated HTTPS / realtime
      v
GATEWAY         -- identity, tenant/workspace, RBAC, command admission, transport
      |
      | canonical platform contract
      v
BACKEND         -- authoritative intelligence, governance, Action Kernel, execution
      |
      v
EXTERNAL WORLD
```

Command Center never invents authority. Gateway never becomes a second business engine. Backend remains the authority for platform state and execution.

## Upgrade program

### CCGW-1 — Identity and Authority Convergence
- Individual operator identity only in production.
- Remove environment-wide role/scope authority from the effective production identity path.
- Canonical role hierarchy: viewer < operator < admin < owner.
- Scope inheritance is monotonic: owner is a superset of admin.
- Workspace membership is explicit and server-enforced.
- Every session carries principal, role, scopes, workspace(s), issued-at and expiry.
- Add negative tests for role escalation, workspace crossing, stale sessions and forged client headers.

### CCGW-2 — Canonical Command Contract
- One versioned command registry is the source contract.
- Command metadata includes id, risk, minimum role, scopes, workspace requirement, backend method/path and verification mode.
- Command Center and Gateway must certify exact command identity and metadata alignment.
- No page may dispatch an unregistered command.
- No UI label may imply execution when the backend contract is absent.

### CCGW-3 — Page-to-Backend Contract Matrix
Every Command Center page gets an executable contract record:

```text
PAGE
 -> query/capability
 -> Gateway route
 -> Backend route/service
 -> response schema
 -> authority requirement
 -> freshness/provenance
```

For mutations:

```text
PAGE
 -> COMMAND ID
 -> Gateway registry
 -> authorization
 -> durable transaction
 -> Backend intent/action
 -> verification
 -> evidence
```

Classifications:
- `authoritative`: backed by an authoritative aggregate or verified execution.
- `backend-bound`: reads real backend data but may not own a complete mutation contract.
- `unbound`: local/demo/unsupported; must not claim backend truth.

Do not use "backend-bound" as a synonym for "complete".

### CCGW-4 — Mission Control becomes the authoritative operator cockpit
The home surface should answer, in seconds:
- What is happening?
- What changed?
- What is unhealthy?
- What requires operator action?
- Which commands are active?
- Why was an action allowed/blocked?
- What evidence proves completion?

Use one authoritative situation model, not dozens of independently polled widgets with conflicting truth.

### CCGW-5 — Command Transaction UX
Every consequential command gets a visible lifecycle:

```text
READY -> AUTHORIZING -> DISPATCHING -> ACKNOWLEDGED
      -> VERIFYING -> COMPLETED
                         |
                         +-> FAILED
                         +-> UNCERTAIN
                         +-> CANCELLED
```

Show transaction ID, correlation ID, actor, workspace, command, risk, timestamps and evidence. Never display HTTP 2xx as business success.

### CCGW-6 — Enterprise Investigation Workspace
A single operator investigation should correlate:
- incident
- command
- transaction
- trace
- event
- service health
- provider receipt
- reconciliation
- audit evidence

The operator should be able to move from symptom to causal evidence without copying IDs between screens.

### CCGW-7 — Realtime with Truth Guarantees
Realtime is acceleration, not authority.
- sequence numbers
- reconnect/resume
- gap detection
- stale-state indicators
- backpressure/coalescing
- authoritative REST/read-model recovery
- event provenance

A disconnected websocket must never leave the UI pretending it is live.

### CCGW-8 — Security Hardening
- HttpOnly, Secure, SameSite production cookies.
- Strict origin policy.
- CSRF protection for cookie-authenticated mutations.
- Request/correlation/trace identity propagation.
- Rate limits by principal + workspace + command risk.
- No arbitrary backend proxy in production.
- Secret redaction in logs, errors and evidence.
- Audit every privileged action.
- Break-glass actions require explicit owner authorization and stronger confirmation.

### CCGW-9 — Operator Human Factors
Elite does not mean visually busy.
- keyboard command palette
- global search
- consistent risk language
- clear disabled/denied/unknown states
- destructive-action confirmation with consequence + scope
- accessible focus management
- no false-green indicators
- reduced-motion support
- mobile/tablet resilience where operationally useful

### CCGW-10 — Performance and Reliability
Budgets:
- bounded initial JS
- lazy page loading
- query deduplication/caching
- bounded polling
- realtime backpressure
- abort stale requests
- error isolation per surface
- offline/reconnect recovery
- no cascading polling storms

### CCGW-11 — Contract Testing in CI
CI must fail when:
- CC command missing from Gateway
- Gateway command missing from CC
- role differs
- required scope differs
- workspace requirement differs
- backend route disappears
- page mutation lacks a capability/command
- an unbound page claims authoritative truth
- route manifests drift

### CCGW-12 — Production Certification
Before declaring elite/enterprise-ready:
1. clean install
2. frontend build
3. Gateway test suite
4. Command Center contract suite
5. role matrix tests
6. workspace isolation tests
7. browser integration tests
8. realtime reconnect test
9. command failure/uncertain test
10. Render staging test
11. controlled privileged command
12. audit/evidence verification

## Current blockers to resolve before live certification

1. Complete page-to-Gateway-to-Backend contract matrix.
2. Remove/retire phantom or simulated controls unless real backend contracts exist.
3. Finish production frontend dependency/build certification.
4. Finish Gateway dependency/test certification.
5. Prove individual operator identity and role hierarchy in Render.
6. Prove workspace isolation using two identities/workspaces.
7. Prove command transaction lifecycle against the live backend.
8. Prove realtime recovery after disconnect.

## Definition of elite completion

A Command Center feature is complete only when:

`UI -> identity -> Gateway -> authorization -> backend contract -> authoritative state/execution -> verification -> evidence -> recovery -> audit`

is executable and tested.

A visually impressive screen with local state, simulated controls, stale data, or an incomplete contract is explicitly **not** counted as production capability.
