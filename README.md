# KDO Control Plane — Elite+ Owner Governance Console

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
# VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY
# REMOTE_BACKEND_URL = Kanyoza FastAPI base
npm run dev
```

Set **control-plane credential** in Settings (must match backend `CONTROL_PLANE_CREDENTIAL`).

Express proxies `/api/v1` and `/director` → `REMOTE_BACKEND_URL`.

## Backend contract checklist (for engine owners)

Wire these so the control plane stays truthful:

### Core telemetry
- [ ] `GET /api/v1/dashboard/live` — counters, resources, status, uptime
- [ ] `GET /api/v1/system/health` · `GET /api/v1/health/deep`
- [ ] `GET /api/v1/topology` — nodes + edges for Organism Map
- [ ] `GET /api/v1/services`

### Intelligence
- [ ] `GET /api/v1/director/status` · tasks · briefing · approvals
- [ ] `GET /api/v1/meta/status` · engines · diagnoses · incidents
- [ ] `POST /api/v1/meta/diagnose` · `POST /api/v1/meta/heal`
- [ ] `GET /api/v1/council/members` · statistics · history
- [ ] `POST /api/v1/council/vote` · authorize · quarantine
- [ ] `GET /api/v1/condition/health`

### Organism / DFMO
- [ ] `GET /api/v1/circulation/snapshot` · blockages · history
- [ ] `POST /api/v1/circulation/heal/:id` · check
- [ ] `GET /api/v1/pulse/*` · `GET /api/v1/workflow/status`

### Operations
- [ ] `GET /api/v1/meta/incidents` · resolve
- [ ] `GET /api/v1/logs/recent` · `GET /api/v1/traces/recent`
- [ ] `GET /api/v1/audit-logs`
- [ ] `GET /api/v1/predictions/*` · quality · competitors

### Governance
- [ ] `GET|POST /api/v1/owner/autonomy` · lockdown
- [ ] `GET /api/v1/keys` · alerts · rate-limits
- [ ] `GET /api/v1/integrations` · plugins

### Realtime (`/ws/control` or configured WS)
- [ ] `auth` frame (token in message body, not query string)
- [ ] `subscribe` topics · `ping`/`pong`
- [ ] event `sequence` + optional `ack`
- [ ] `resume` from sequence on reconnect
- [ ] payloads: `telemetry` / `stats` / incident / autonomy / health events

## Stack

React 19 · Vite 6 · Zustand · TanStack Query · Tailwind 4 · Express · Supabase Auth · Motion · Recharts

## Version

`2.16.3` — Director/Meta truth pass · workflow toggle fail-loud · backend contract checklist.
