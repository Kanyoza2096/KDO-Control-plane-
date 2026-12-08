# KDO Command Center

An isolated adoption trial that brings the complete Builderz Labs Mission
Control application into the KDO repository as a **separate, independently
runnable frontend**, rebranded and backed by a read-only KDO adapter.

- Upstream: `builderz-labs/mission-control` @ `60e80e1e8efa55bf08dadf43504d1074dfae6b58`
- License: MIT, Copyright (c) 2026 Builderz Labs (see `LICENSE`, `UPSTREAM.md`,
  `THIRD_PARTY_NOTICES.md`)
- This app does **not** replace or modify the root KDO Vite application. The
  root app remains the fallback.
- KCPG is the only browser-facing authority boundary. The upstream local
  runtime (SQLite, agent execution, gateway, terminal/node-pty, filesystem) is
  disabled.

## Requirements

- Node.js 20+ (built with Node 24 in this environment)
- npm

## Install

```bash
cd apps/kdo-command-center
npm install
```

npm 12 may report blocked install scripts for `node-pty`, `@parcel/watcher`,
`@swc/core`, and `vue-demi`. This does not block the build; `node-pty` is
intentionally unused because the PTY runtime is disabled.

## Configure

Copy `.env.example` to `.env.local` and set the KCPG gateway origin:

```bash
NEXT_PUBLIC_KCPG_REST_BASE=https://<your-kcpg-gateway>/api/v1
# or
NEXT_PUBLIC_KCPG_ORIGIN=https://<your-kcpg-gateway>
NEXT_PUBLIC_KDO_SIGN_IN_URL=https://<your-kdo-control-center>
```

Without a configured origin the app renders an explicit "not connected" state.
It never invents data.

## Run

```bash
# development (port 3100)
npm run dev

# production build and start
npm run build
npm run start
```

## Validate

```bash
npx tsc --noEmit
npx eslint .
npm test
npm run build
```

Ten upstream tests are excluded because they assert CI workflows,
`docker-compose.yml`, `scripts/`, `ops/`, or the upstream README, none of which
are copied into this isolated app. See `docs/KDO_STATUS_AND_LIMITATIONS.md`.

## What is connected

Only panels with a verified KDO read contract render KDO data:

- **Overview** — `/auth/session`, `/dashboard/live`, `/system/health`,
  `/health/deep`, `/command-center/read-model`, `/commands`
- **Monitor** — `/system/health`, `/health/deep`, `/command-center/read-model`

Every other panel is preserved in the navigation catalogue and renders an
explicit **Not connected** or **Disabled for KDO** state. See
`docs/KDO_MIGRATION_MAPPING.md`.

## Safety posture

- All upstream `/api/*` routes return `503 KDO_UPSTREAM_RUNTIME_DISABLED`.
- `/login`, `/setup`, and `/docs` redirect to `/`.
- `src/lib/db.ts` and `src/lib/pty-manager.ts` refuse to run in KDO mode.
- No mutation or dispatch path exists. KDO Action Kernel / Guardian / approval
  gates are not bypassed.
- No fabricated metrics, presence, task state, activity, cost, health, evidence,
  schedules, or approvals.

See `docs/KDO_SECURITY_BOUNDARY.md` for the threat model.

## Documentation

- `docs/KDO_INTEGRATION_CONTRACTS.md` — inspected KDO API/session/workspace/realtime contracts
- `docs/KDO_MIGRATION_MAPPING.md` — every upstream panel → Keep/Adapt/Rewrite/Disable
- `docs/KDO_SECURITY_BOUNDARY.md` — threat model and controls
- `docs/KDO_STATUS_AND_LIMITATIONS.md` — what was validated, what was not, and next steps
- `UPSTREAM.md` / `THIRD_PARTY_NOTICES.md` — provenance, license, modifications

## Structure

```
apps/kdo-command-center/
  src/app/[[...panel]]/page.tsx   # KDO shell entry; upstream Home preserved but unused
  src/lib/kdo/                    # adapter boundary
    client.ts                     # verified-endpoint GET transport
    adapters/                     # session, system, commands, read-model
    capabilities.ts               # panel mapping + gating
    provider.tsx                  # narrow adapter state
    kdo-home.tsx                  # KDO shell
  src/proxy.ts                    # disables upstream APIs, static health probes
  src/lib/db.ts                   # SQLite guard
  src/lib/pty-manager.ts          # PTY guard
  docs/
```
