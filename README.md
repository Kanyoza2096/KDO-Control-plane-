# KDO Control Plane — Pure Projector

This UI is the **complete controller** for the Kanyoza SaaS organism backend.

It does **not** invent metrics, uptime, session counts, seeded lists, or simulated telemetry.
Every number and row is either live from the backend or explicitly empty (`—` / “No data”).

## Design law

1. Frontend is a projector — the backend cooks, the UI shows.
2. No demo login, no auto-auth bypass.
3. No secrets in WebSocket query strings.
4. No seeded `useState([...fake rows...])`.
5. Empty until the organism answers.

## Coverage

- **Dashboard** — `/dashboard/live`, metrics, resources, workflows, activity store  
- **Posts / Channels** — `/posts`, `/analytics/posts-performance`  
- **Guardian / Incidents** — `/guardian/status`, `/issues`  
- **Council** — `/council/members`, `/statistics`  
- **Director / Tasks / Meta** — director + meta routes  
- **Circulation / Pulse / Heartbeat / Reflexes / Dreams** — organism + circulation  
- **Brands, Users, Tenants, Notifications, Messenger, Scheduler, Features, Keys, Plugins, Logs, Audit, Analytics, Monitoring, Integrations, Knowledge, Security, Topology, Services, Predictions, Competitors, Quality, GitHub, MIS, …**  
  — each has `LiveResourceList` and/or live stats bound to real endpoints  

When an endpoint returns nothing, the page shows an honest empty state — never theater.

## Run

```bash
npm install
cp .env.example .env.local
# VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY
# REMOTE_BACKEND_URL = Kanyoza FastAPI base
npm run dev
```

Set **master token** in Settings (must match backend `MASTER_API_TOKEN`).

Express proxies `/api/v1` and `/director` → `REMOTE_BACKEND_URL`.

## Stack

React 19 · Vite 6 · Zustand · TanStack Query · Tailwind 4 · Express · Supabase Auth
