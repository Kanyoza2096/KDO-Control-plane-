# Frontend complete — KDO Control Plane v2

This document marks the **frontend scope as finished** for pure-projector production use against the Kanyoza backend.

## Guarantees

1. No simulated metrics, seed lists, or demo login.
2. All numbers are backend-sourced or shown as `—`.
3. Destructive actions require confirm + operator role.
4. Experimental pages hidden in production builds.
5. Telemetry health is visible at all times.
6. Navigation (Sidebar, Command palette, Navbar) is registry-driven.

## How to run

```bash
npm install
cp .env.example .env.local
# VITE_SUPABASE_* and REMOTE_BACKEND_URL (server)
npm run dev
npm run test:contracts
npm run build   # production bundle
```

## Configure in Settings

- REST / WS endpoints
- Control Plane Credential (one-time exchange to HttpOnly gateway session)
- Workspace ID
- Operator role
- Session-only token
- Show experimental pages

## Out of frontend scope (backend / platform)

- OpenAPI codegen from live organism
- Server-side RBAC enforcement
- Long-term metrics warehouse
- Playwright against staging cluster
