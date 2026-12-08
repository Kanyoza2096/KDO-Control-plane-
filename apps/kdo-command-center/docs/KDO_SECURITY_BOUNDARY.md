# KDO Command Center security boundary and threat model

## 1. Trust boundaries

```
Browser (KDO Command Center UI)
   │  cookies (credentials: 'include')
   │  X-Correlation-ID / X-Control-Plane: kdo / X-Workspace-ID
   ▼
KCPG gateway  ── authoritative authn, authz, workspace scope, policy
   │
   ▼
KDO backend / Action Kernel / Guardian / approval gates / engines
```

- **KCPG is the sole browser-facing authority boundary.**
- The Next.js server in this app is **not** an API proxy and **not** an auth
  authority. It serves static/UI assets and a small number of static health
  responses.
- The upstream Mission Control local runtime (SQLite, gateway, agent execution,
  PTY, filesystem) is **out of the trust boundary** and disabled.

## 2. Assets

| Asset | Location | Protection |
| --- | --- | --- |
| KCPG session cookie | Browser, HttpOnly (set by KCPG) | Never read by JS; `credentials: 'include'` only |
| Workspace id | KCPG session projection | Sent as `X-Workspace-ID` from session only |
| Command/evidence data | KCPG responses | Read-only rendering; no persistence |
| Upstream SQLite DB | Container filesystem | Never opened in KDO mode |
| Terminal / PTY | Container | Never spawned in KDO mode |
| Secrets / provider keys | KCPG/backend only | Never shipped to browser |

## 3. Authentication

Threats and controls:

| Threat | Control |
| --- | --- |
| Second auth authority | Upstream `/login`, `/setup`, `/api/auth/*` are unreachable. `/login` and `/setup` redirect to `/`; all `/api/*` return 503. |
| Session forgery in browser | Session is projected from `GET /auth/session`; only `status === 'active'` is accepted. No client-side role/workspace synthesis. |
| Stale session | Every request is gateway-authoritative. A 401 forces `unauthorized`; the adapter clears all data. |
| Credential exposure | No API keys or tokens are read, stored, or rendered in browser code. No `Authorization` header is set by this app. |
| BroadcastChannel spoofing | Not used. The app does not treat cross-tab messages as authorization. |

## 4. Workspace isolation

| Threat | Control |
| --- | --- |
| Caller-supplied workspace | `X-Workspace-ID` comes only from the KCPG session projection (`src/lib/kdo/workspace.ts`). The adapter has no workspace input parameter exposed to UI. |
| Cross-workspace read | KCPG/backend/RLS enforce isolation. The browser guard is defensive only. |
| Workspace switch | This app performs no workspace switch. Switching happens in the KDO control plane. |

## 5. API proxy / server surface

| Threat | Control |
| --- | --- |
| Upstream privileged API exposure | `src/proxy.ts` returns `503 KDO_UPSTREAM_RUNTIME_DISABLED` for every `/api/*` path except two static health probes. |
| SSRF / open proxy | This app has no server-side proxy to KCPG. The browser talks to KCPG directly under origin policy. |
| Path traversal into upstream routes | Middleware matches all non-static paths and denies `/api/*` before routing. |
| Health probe abuse | `/api/health` and `/api/status?action=health` return static JSON only; no DB access. |

## 6. CSRF / CORS

| Threat | Control |
| --- | --- |
| CSRF on mutations | This app performs **no** state-changing requests. Every adapter request is `GET`. |
| Cross-origin credential leak | Requests use `credentials: 'include'` only to the allowlisted KCPG origin. KCPG must enforce an explicit CORS allowlist and CSRF defences. |
| Cookie scope | KCPG owns cookie attributes (`HttpOnly`, `Secure`, `SameSite`). This app sets no cookies. |
| Origin policy | `src/lib/kdo/endpoints.ts` rejects non-http(s) and disallowed origins; production requires an explicit KCPG origin. |

**Required KCPG configuration (not performed here):** allowlist this app's
origin, send `Access-Control-Allow-Credentials: true`, and apply the KCPG CSRF
policy to any future non-GET path.

## 7. Realtime

- Realtime is **not wired**. The adapter is polling-free and read-only on
  demand.
- When wired, the client must join only the workspace-bound room and must not
  treat a domain event name as evidence. Health/freshness may advance only when
  the payload contains authoritative fields, mirroring the root KDO
  `kcpgTransport` rules.
- CSP already permits `ws:`/`wss:`; production should tighten this to the KCPG
  origin.

## 8. Secrets

- No secrets in source, build output, or browser bundles.
- Only `NEXT_PUBLIC_KCPG_REST_BASE` / `NEXT_PUBLIC_KCPG_ORIGIN` (public origin)
  and `NEXT_PUBLIC_KDO_SIGN_IN_URL` are used.
- `.env.example` documents names only, never values.
- Upstream `.env` files were not copied.

## 9. Local database

- `src/lib/db.ts` calls `assertUpstreamRuntimeDisabled('SQLite database')` before
  opening a connection.
- Module-load initialisation is skipped when the guard is active.
- The edge proxy denies all upstream `/api/*` routes, so no route handler that
  imports the DB is reachable.
- Result: KDO data is **never** persisted in upstream SQLite.

## 10. Terminal / node-pty / filesystem

- `createPtySession()` calls `assertUpstreamRuntimeDisabled('terminal/PTY runtime')`.
- No KDO route exposes PTY, terminal, shell, or filesystem operations.
- The upstream `/api/pty`, `/api/spawn`, `/api/super/*`, `/api/diagnostics`,
  `/api/debug` routes are denied at the edge.
- node-pty's install script was blocked by npm; it is intentionally unused.

## 11. Action Kernel / governance

- This app has **no mutation or dispatch path**. It never calls
  `dispatchGovernedCommand()`.
- Every KDO mutation must go through the Action Kernel, Guardian, approval
  gates, and KCPG policy. A browser cannot execute engines or agents directly.
- The disabled Approvals panel is deliberate: the upstream exec-approval
  runtime must not stand in for KDO approval gates.

## 12. Supply chain / licensing

- Upstream pinned at `60e80e1e8efa55bf08dadf43504d1074dfae6b58`.
- MIT license and copyright preserved (`LICENSE`, `THIRD_PARTY_NOTICES.md`).
- No Builderz Labs or Mission Control trademarks are used in the KDO product.
- `npm install` is lockfile-backed (`package-lock.json`).

## 13. Residual risks and required follow-up

1. **CSP tightening:** `connect-src` currently includes broad `ws:`/`wss:` and
   localhost for upstream parity. Production should restrict to the KCPG origin.
2. **Compiled upstream routes:** the build still emits the upstream `/api/*`
   route handlers. They are unreachable through middleware and guarded at the
   module level, but a future change should exclude them from the build for
   defence in depth.
3. **KCPG CORS/CSRF:** must be configured for this app's origin before any
   real deployment.
4. **Realtime:** not implemented; no event-as-evidence path exists yet.
5. **Disabled panels:** must not be enabled until a KDO contract, permission
   model, and governance path are confirmed.
