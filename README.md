# KDO Control Plane — Elite+ Owner Governance Console

### V2.35 — System Command Center Capability Foundation

The Control Plane is the internal KDO system command center. V2.34 adds a read-only **Capabilities** command surface backed by the runtime `/commands` registry. It is deliberately not a customer-facing feature catalog and does not infer certification or customer exposure from command existence.

Capability promotion lifecycle planned by the architecture: `IMPLEMENTED → INTERNAL_ONLY → TESTING → OPERATIONAL → CERTIFIED → CUSTOMER_ENABLED`.


This UI is the **control plane** for the Kanyoza SaaS organism.

It observes, understands, governs, and commands.  
It does **not** invent metrics, uptime, session counts, seeded lists, or simulated telemetry.

Every number and row is either live from the backend or explicitly empty (`—` / “No data” / UNKNOWN).

## Design laws

1. Frontend is a projector — the backend cooks, the UI shows.
2. **Never fake health.** Backend unavailable ≠ healthy. Empty ≠ zero. Demo ≠ live.
3. No demo login, no auto-auth bypass.
4. No secrets in WebSocket query strings.
5. No seeded `useState([...fake rows...])`.
6. Dangerous commands never report success on transport failure.
7. DEMO mode is explicit opt-in (Settings → Telemetry mode).

## Architecture

See [ARCHITECTURE.md](./ARCHITECTURE.md) for the locked Elite+ design (five planes, truth layer, command lifecycle).

## Page taxonomy

| Level | Pages |
|-------|--------|
| **Command** | Mission Control |
| **Intelligence** | Brain Center, Council, Director, Meta Engine, Condition, AI Center |
| **Organism** | Organism Map, DFMO/Circulation, Pulse, Events, Workflows, Plugins |
| **Operations** | Incidents, Guardian, Live Logs, Traces, Experiments, Analytics |
| **Governance** | Autonomy, Security, Audit, Settings |

## Mobile

Phone-first shell: hamburger drawer, **bottom tabs** (Mission · Incidents · Autonomy · Settings · More), safe-area padding, touch-sized controls. Desktop keeps the side nav.

## Run

```bash
npm install   # or bun install
cp .env.example .env.local
Configure only VITE_KCPG_* gateway endpoints in .env.local
npm run dev
```

### Secure Sign-In architecture

The Control Plane does not connect to Supabase directly and contains no identity-provider client or credentials. The browser sends email/password only to the KCPG Gateway over HTTPS. KCPG authenticates to the KDO backend with its service credential; KDO performs the Supabase Auth password grant server-side using the staging project's public anon key, validates the resulting identity, and resolves workspace membership plus platform authority. KCPG then issues the HttpOnly browser session.

Configure SUPABASE_URL and SUPABASE_ANON_KEY on the KDO backend service only. Keep SUPABASE_SERVICE_ROLE_KEY server-side for backend database operations; it is never used for password sign-in. Do not configure VITE_SUPABASE_* variables or place any Supabase key in the frontend build. Passwords are not logged or persisted by the gateway/backend auth exchange.
The frontend does not proxy backend traffic. Browser requests go to KCPG, which governs and forwards requests to FastAPI.

## Backend contract checklist (for engine owners)

Wire these so the control plane stays truthful:

### Core telemetry
- [x] `GET /api/v1/dashboard/live` — counters, resources, status, uptime
- [x] `GET /api/v1/system/health` · `GET /api/v1/health/deep`
- [x] `GET /api/v1/topology` — nodes + edges for Organism Map
- [x] `GET /api/v1/services`

### Intelligence
- [x] `GET /api/v1/director/status` · tasks · briefing · approvals
- [x] `GET /api/v1/meta/status` · engines · diagnoses · incidents
- [x] `POST /api/v1/meta/diagnose` · `POST /api/v1/meta/heal`
- [x] `GET /api/v1/council/members` · statistics · history
- [x] `POST /api/v1/council/vote` · authorize · quarantine
- [x] `GET /api/v1/condition/health`

### Organism / DFMO
- [x] `GET /api/v1/circulation/snapshot` · blockages · history
- [x] `POST /api/v1/circulation/heal/:id` · check
- [x] `GET /api/v1/pulse/*` · `GET /api/v1/workflow/status`

### Operations
- [x] `GET /api/v1/meta/incidents` · resolve
- [x] `GET /api/v1/logs/recent` · `GET /api/v1/traces/recent`
- [x] `GET /api/v1/audit-logs`
- [x] `GET /api/v1/predictions/*` · quality · competitors

### Governance
- [x] `GET|POST /api/v1/owner/autonomy` · lockdown
- [x] `GET /api/v1/keys` · alerts · rate-limits
- [x] `GET /api/v1/integrations` · plugins

### Realtime (`/ws/control` or configured WS)
- [x] `auth` frame (token in message body, not query string)
- [x] `subscribe` topics · `ping`/`pong`
- [x] event `sequence` + optional `ack`
- [x] `resume` from sequence on reconnect
- [x] payloads: `telemetry` / `stats` / incident / autonomy / health events

## Stack

React 19 · Vite 6 · Zustand · TanStack Query · Tailwind 4 · Express · KCPG Gateway Auth · Motion · Recharts

## Version

`2.25.0` — Director/Meta truth pass · workflow toggle fail-loud · backend contract checklist.


## P77 — Business Activation Review Loop

Business Activation now supports scoped human review/re-extraction for the two v1 fact types. Confirmation is session-only until the backend Knowledge persistence boundary is implemented in Phase 5. See `P77_BUSINESS_ACTIVATION_REVIEW_LOOP.md`.

## Unified Command Environment — shell configuration

The application shell displays an explicit environment label in the global header. Set `VITE_KDO_ENVIRONMENT` to exactly one of `development`, `staging`, or `production` in the build environment for each deployment. The UI intentionally does not infer the deployment environment from Vite's build mode: a production build can be deployed to staging. If the variable is missing or invalid, the shell displays **ENV UNCONFIGURED** rather than guessing. This value is a display label, not a security boundary; backend environment isolation and authorization remain authoritative.

The shell includes a keyboard skip link to the main content, stronger focus indicators, and responsive environment labeling. These changes do not grant command authority or change the Gateway execution path.


### Operator display theme

The authenticated command shell supports a user-selectable dark/light presentation theme. The preference is stored locally as `kdo-ui-theme`; it affects presentation only and does not change authentication, authorization, workspace scope, command policy, or backend authority. Dark remains the default when no preference is available.
