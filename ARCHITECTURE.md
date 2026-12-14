# Kanyoza Control Plane — Elite+ Architecture (Locked)

> Control plane observes → understands → governs → commands.  
> It never performs data-plane work. It never fakes health.

## Five Planes

```
┌─────────────────────────────────────────────┐
│              CONTROL PLANE                  │
│       Owner interface + governance          │
└──────────────────────┬──────────────────────┘
                       │
┌──────────────────────▼──────────────────────┐
│           INTELLIGENCE PLANE                │
│ Director / Condition / Meta / Council / AI  │
└──────────────────────┬──────────────────────┘
                       │
┌──────────────────────▼──────────────────────┐
│             OBSERVABILITY PLANE             │
│ Logs / Metrics / Traces / Events / Health   │
└──────────────────────┬──────────────────────┘
                       │
┌──────────────────────▼──────────────────────┐
│               DATA PLANE                    │
│ Plugins / Workers / Agents / APIs           │
└──────────────────────┬──────────────────────┘
                       │
┌──────────────────────▼──────────────────────┐
│              EXTERNAL WORLD                 │
│ Facebook / APIs / Databases / Users         │
└─────────────────────────────────────────────┘
```

## Truth Layer (non-negotiable)

Every metric is an `ObservedMetric<T>`:

```ts
interface ObservedMetric<T> {
  value: T | null;
  source: "backend" | "websocket" | "cache" | "demo" | "none";
  observedAt: string | null;
  staleAfterMs: number;
  confidence: number;
}
```

Canonical display states:

| State            | Meaning                                      |
|------------------|----------------------------------------------|
| LIVE             | Fresh observation from backend/WS            |
| STALE            | Last value older than staleAfterMs           |
| DEGRADED         | Partial connectivity                         |
| BACKEND DISCONNECTED | No usable link                          |
| DEMO MODE        | Explicitly labelled, never mixed with live   |
| UNKNOWN          | No observation — show "—", never invent 97%  |

**Rules**

1. Backend unavailable ≠ healthy  
2. API error ≠ success  
3. Empty response ≠ zero  
4. Missing telemetry ≠ 100%  
5. Demo data ≠ live data  

## Page Taxonomy (16 primary + supporting)

### LEVEL 1 — COMMAND
- **Mission Control** (`dashboard`) — owner cockpit: system health, autonomy, critical incidents, engine health, throughput, cost, queue pressure, security, active decisions.

### LEVEL 2 — INTELLIGENCE
- **Brain Center** — Director / Meta / Condition summaries, decision queue, recommendations, confidence, evidence.
- **Council** — 12 members, votes, dissent, consensus, history.
- **AI Center** — providers, models, routing, cost, latency, tokens, fallbacks, budgets.
- Director, Meta Engine, Condition Engine.

### LEVEL 3 — ORGANISM
- **Organism Map** — live topology (`GET /topology` + realtime events). Not decorative.
- **DFMO / Circulation** — flow score, blockages, sensors.
- **Events** — nervous system.
- **Plugins / Integrations** — organs.
- **Workflows** — physiological processes (status, executions, p50/p95/p99, failure rate).

### LEVEL 4 — OPERATIONS
- **Incidents** — detection → diagnosis → remediation → verification.
- **Live Logs / Traces** — distributed tracing (trace_id, span_id, parent, duration, attributes).
- **Experiments / Predictions** — digital-twin style controlled change proposals.

### LEVEL 5 — GOVERNANCE
- **Autonomy** — OBSERVE | SUPERVISED | AUTONOMOUS | EMERGENCY LOCKDOWN.
- **Security** — identity, RBAC, sessions, policy violations, owner actions.
- **Audit** — immutable append-only trail (event_id, actor, action, policy, correlation, outcome). Never hardcoded.
- **Settings**.

## Command lifecycle (dangerous ops)

```
Owner → AuthN → AuthZ → Risk classify → Policy →
  Council? → Owner approval? → Execute → Verify → Audit
```

Frontend must **never** treat a failed request as success (especially autonomy mode changes).  
On failure: REQUEST FAILED / UNKNOWN STATE / VERIFY BACKEND.

## Realtime contract (target)

```
CONNECT → AUTHENTICATE → AUTHORIZE → SUBSCRIBE →
HEARTBEAT → EVENT STREAM → ACK / SEQUENCE →
RECONNECT → RESUME FROM OFFSET
```

Current implementation: auth frame + ping/pong + event dispatch.  
Next: sequence numbers, resume, dedup, explicit subscription topics.

## Operational attention read model (canonical)

Mission Control's Operational Activity surface reads one canonical, workspace-scoped,
read-only contract instead of aggregating legacy endpoints in the browser:

```
GET /api/v1/operational-attention
GET /api/v1/operational-attention/decision-queue     (operator+)
GET /api/v1/operational-attention/recommendations    (advisory only)
GET /api/v1/operational-attention/events             (bounded cursor replay)
```

Rules:

- The backend derives the workspace from the authenticated context. The browser sends no
  workspace selector for these reads.
- Every response declares `actionAuthorityGranted = false`. The read model is never an
  action authority; approval and dispatch stay on the existing governed endpoints.
- Recommendations are advisory only and expose no approval affordance.
- Events are cursor polling, not websocket push. A gap or stale cursor forces a snapshot
  refetch; an invalid cursor is reset.
- A failed or denied read is rendered as UNAVAILABLE or STALE, never as an empty feed or a
  fabricated success.

The KCPG Gateway must allowlist `/operational-attention` before browser traffic reaches the
route. Until then the surface renders the gateway denial as UNAVAILABLE (see
`docs/KDO_OPERATIONAL_ATTENTION_CANONICAL_INTEGRATION.md`).

## Polyglot gateway recommendation

```
React Control Plane
        │ HTTPS / WS
        ▼
 Node.js Control Gateway   (auth, RBAC, rate limit, fanout, command routing)
        │ internal
        ▼
 Python engines            (Director, Condition, Meta, Council, DFMO, AI orchestration)
```

## What we will not do

- Rebuild the React project from scratch.
- Let demo data masquerade as production telemetry.
- Put LLM keys or admin secrets in the browser.
- Make React responsible for orchestration.
- Expand to dozens more top-level pages; deepen the existing ones.

## Implementation phases

| Phase | Focus                         | Priority |
|-------|-------------------------------|----------|
| A     | Truth layer + Audit/Traces/Autonomy/Sidebar    | 🔴       |
| B     | Backend contract completeness | 🟠       |
| C     | Realtime hardening            | 🟠       |
| D     | Governance command pipeline   | 🔴       |
| E     | Intelligence wiring           | 🟠       |
| F     | Real observability (OTel)     | 🟠       |

---

*Architecture maturity ≈ 90%. Functional control-plane maturity rises as truth layer + wiring land.*


## Operator cue

**🧬** marks organism / control-plane identity surfaces (credentials, live link). Never use decorative health theater next to this cue.

## 2.14.0 Control Gateway contract

```text
Browser
  │ HTTPS / WebSocket
  ▼
Node Control Gateway
  ├─ HttpOnly session exchange
  ├─ RBAC + scopes
  ├─ rate limiting
  ├─ correlation/workspace propagation
  ├─ command governance boundary
  ├─ REST proxy
  └─ WebSocket auth/fanout boundary
       │ internal trust zone
       ▼
Python Autonomous Core
```

The browser is a projector and operator surface. It must not hold or persist the upstream infrastructure credential. LLMs may propose analysis/actions; deterministic policy and authorization decide whether an action may execute.
