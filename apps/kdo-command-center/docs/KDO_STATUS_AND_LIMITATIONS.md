# KDO Command Center — status and limitations

## Identity

- App: `apps/kdo-command-center`
- Package: `kdo-command-center@0.1.0-kdo.1`
- Branch: `replatform/mission-control-kdo-frontend`
- Reviewed KDO base: `1f9e43a` (PR #201 head)
- Upstream: `builderz-labs/mission-control` @ `60e80e1e8efa55bf08dadf43504d1074dfae6b58` (MIT)

## Implemented

1. Full upstream Next.js application copied into an isolated directory with its
   own `package.json`, lockfile, `next.config.js`, `tsconfig`, and `public/`.
2. KDO adapter boundary under `src/lib/kdo/`:
   - `mode.ts`, `endpoints.ts`, `session.ts`, `workspace.ts`, `contracts.ts`,
     `capabilities.ts`, `runtime-guard.ts`
   - `client.ts` (verified-endpoint GET transport with KCPG headers)
   - `adapters/{session,system,commands,read-model}.ts`
   - `provider.tsx`, `ui.tsx`, `not-connected.tsx`, `overview.tsx`,
     `monitor.tsx`, `panel-gate.tsx`, `kdo-header.tsx`, `kdo-home.tsx`
3. KDO shell replaces the upstream boot path in
   `src/app/[[...panel]]/page.tsx`. Upstream `UpstreamHome` is preserved below
   but never renders while `KDO_ADAPTER_MODE` is true.
4. Rebranding: title/metadata, favicon, nav rail, header, locale strings, and
   removal of upstream promo/attribution/logout surfaces.
5. Hard disable of the upstream runtime:
   - all `/api/*` return `503 KDO_UPSTREAM_RUNTIME_DISABLED`
   - `/login`, `/setup`, `/docs` redirect to `/`
   - `db.ts` and `pty-manager.ts` refuse to run
6. Capability gating for every panel. Only Overview and Monitor are connected.
7. CSP `connect-src` includes the configured KCPG origin.

## Validation (actually run)

Working directory: `apps/kdo-command-center`

| Command | Result |
| --- | --- |
| `npm install --no-audit --no-fund` | exit 0, 925 packages |
| `npx tsc --noEmit` | exit 0 |
| `npx eslint .` | exit 0 (after scoping one upstream-only React Compiler rule to three disabled panels) |
| `npm test` | exit 0, 198 test files passed, 1661 tests passed, 3 skipped |
| `npm run build` | exit 0, Next.js 16.5.1 webpack, 113 static pages generated |
| `node -e "require('better-sqlite3')"` | module loads (but is guarded from use) |
| `npm run start` + `curl` smoke test | `/` 200 with KDO branding; `/api/health` 200 static; `/api/tasks` 503 disabled; `/api/auth/session` 503; `/login` and `/docs` 307 → `/`; `/monitor` 200; no SQLite file created |

### Runtime smoke test (exact observations)

```
GET /                 -> 200, HTML contains "KDO Command Center"
GET /monitor          -> 200, HTML contains "KDO Command Center"
GET /api/health       -> 200 {"ok":true,"service":"kdo-command-center","upstream_runtime":"disabled"}
GET /api/status?action=health -> 200 same static body
GET /api/tasks        -> 503 {"code":"KDO_UPSTREAM_RUNTIME_DISABLED",...}
GET /api/auth/session -> 503
GET /login            -> 307 Location: /
GET /docs             -> 307 Location: /
find *.db / *.sqlite* -> none created
```

This verifies the security boundary, not the KDO data path (no live KCPG was
available).

### Install-script note

npm 12 reported four blocked install scripts: `node-pty`, `@parcel/watcher`,
`@swc/core`, `vue-demi`. This did **not** block the build. `node-pty` is
intentionally unused because the PTY runtime is disabled. If a future panel
needs a native module, review and approve its install script explicitly.

### Test scoping

- Vitest sets `KDO_ALLOW_UPSTREAM_RUNTIME=1` so upstream DB helper unit tests
  can exercise SQLite. This is test-only; the production guard still defaults to
  disabled.
- Ten upstream test files are excluded because they assert artifacts that were
  intentionally not copied into this isolated app: CI workflow YAML,
  `docker-compose.yml`, `scripts/`, `ops/`, and the upstream README. They are
  listed in `vitest.config.ts` with the same rationale.
- `src/proxy.test.ts` was rewritten to assert the KDO boundary: host allowlist,
  static health probes, `503` for every other `/api/*`, and redirects for
  `/login`, `/setup`, `/docs`.
- `navigation-activity-client-security.test.ts` was updated to assert the nav
  carries no upstream logout or settings mutation.

## Not verified (candid)

- **No runtime/visual verification against a live KCPG.** No KCPG origin or
  active KDO session was available in this environment. The read adapters are
  contract-verified from source, but their live payload shapes were not observed
  end-to-end.
- **No realtime verification.** Realtime is not wired.
- **No mutation/governance verification.** No mutation path exists.
- **No browser screenshot/UX sign-off.** Build and static checks passed; visual
  behaviour of the KDO shell was not exercised in a browser.

## Known limitations

1. The build still compiles the upstream `/api/*` route handlers. They are
   unreachable (middleware 503) and guarded at the module level, but excluding
   them from the build is a follow-up hardening item.
2. `connect-src` retains upstream broad `ws:`/`wss:` and localhost entries.
   Tighten to the KCPG origin for production.
3. KCPG CORS/CSRF configuration for this app's origin is required before any
   real deployment and was not changed.
4. Disabled panels remain in the navigation catalogue and render an explicit
   "not connected/disabled" state. They must be enabled only after a KDO
   contract and permission model are confirmed.
5. The upstream `AuthExpiredListener` remains mounted; it only logs a browser
   custom event and performs no network or auth action in KDO mode.
6. `better-sqlite3` is installed because upstream routes import it. The guard
   prevents it from opening a database, but it is still a dependency.

## Environment variables

See `.env.example`:

- `NEXT_PUBLIC_KCPG_REST_BASE` (preferred) or `NEXT_PUBLIC_KCPG_ORIGIN`
- `NEXT_PUBLIC_KDO_SIGN_IN_URL` (defaults to `/`; no URL is invented)
- `KDO_ALLOW_UPSTREAM_RUNTIME` — local parity escape hatch only; never set in a
  KDO deployment.

## Next integration actions

1. Map `/topology` into the Nodes panel.
2. Confirm KDO contracts for activity, logs, cost, schedules, alerts, audit,
   identity, and Guardian, then enable panels one at a time.
3. Wire workspace-bound realtime with event-as-evidence rules.
4. Exclude upstream API routes from the build.
5. Run a live KCPG smoke test with a real session before promoting beyond the
   adoption trial.
