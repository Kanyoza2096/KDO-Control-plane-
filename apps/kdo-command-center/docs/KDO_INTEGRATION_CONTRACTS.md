# KDO integration contracts (inspected, not invented)

This document records the **real** KDO contracts found in the reviewed base
(`replatform/mission-control-kdo-frontend`, head `1f9e43a`) before any KDO
wiring was added to this app. Nothing below is guessed.

## 1. Browser transport and API client

Source: `src/lib/apiClient.ts` (root KDO app).

- Every browser request goes to the configured KCPG gateway. The browser is
  **never** a direct KDO backend client.
- `request()` resolves the base from `getKCPGRestBase()` and validates it with
  `isAllowedKCPGUrl()`. A rejected target throws before any network call.
- Fetch options: `credentials: 'include'`.
- Headers on every request:
  - `Accept: application/json`
  - `X-Correlation-ID: <uuid>`
  - `X-Control-Plane: kdo`
  - `X-Workspace-ID: <bound workspace>` — omitted for `/workspaces/:id/switch`
  - `Idempotency-Key` for governed command dispatch.
- A gateway `401` is treated as authoritative session expiry/revocation and
  clears the local projector. `403` is **not** treated as expiry; a valid
  session can legitimately be forbidden for one operation.
- Error bodies are normalised to a string; arbitrary non-JSON bodies are not
  retained (secret/HTML leakage defence).

## 2. Session authority

Source: `src/lib/sessionContract.ts`.

- `GET /auth/session` is the authoritative session projection.
- `status` is one of `active | expired | revoked | disconnected | unknown`.
- **Only `status === 'active'` is authenticated.**
- `role` (`viewer | operator | owner | admin`) and `scopes` are separate
  predicates. `isAuthorizationReady` requires `active` + a role + at least one
  scope.
- `workspaceId` is reported by KCPG. The browser must not manufacture it.

Source: `src/lib/sessionAuthoritySync.ts`.

- `BroadcastChannel` is only a wake-up/invalidation hint. Its payload is never
  trusted as authorization evidence. Receiving a message forces a fresh
  `GET /auth/session`.

## 3. Workspace isolation

Source: `src/lib/workspaceIsolation.ts`.

- The browser guard is **defensive only**. KCPG/backend/RLS remain the
  authoritative enforcement boundary.
- `authorizeWorkspaceContext` rejects unauthenticated, no-workspace, and
  mismatched-workspace contexts.
- The UI must never substitute a caller-supplied workspace for the active
  gateway session workspace.

## 4. Realtime

Source: `src/lib/kcpgTransport.ts`, `src/hooks/useWebSocket.ts`.

- Socket.IO namespaces: `/dashboard`, `/system`, `/council`.
- Transport: `websocket` then `polling`, `withCredentials: true`.
- On connect, the client emits `join` with the bound `workspaceId`; the gateway
  acknowledges only after checking the workspace against the authenticated
  principal's allowed set.
- Recognised event types include `system.health.changed`,
  `autonomy.state.changed`, `workflow.*`, `incident.*`, `command.result`.
- Domain event names alone are not evidence; payloads must contain
  authoritative health fields before advancing freshness.
- Realtime is **not** wired in this adoption trial. The adapter is read-only
  and does not subscribe.

## 5. Verified read-only endpoints used by this app

Confirmed in `src/lib/apiClient.ts` and consumed in KDO pages:

| Method | Path (relative to `/api/v1`) | KDO source method |
| --- | --- | --- |
| GET | `/auth/session` | `getSession` |
| GET | `/dashboard/live` | `getDashboardLive` |
| GET | `/system/health` | `getSystemHealth` |
| GET | `/health/deep` | `getDeepHealth` |
| GET | `/topology` | `getSystemTopology` |
| GET | `/commands` | `getControlCommands` |
| GET | `/command-center/read-model` | `getCommandCenterReadModel` |

The adapter allowlist in `src/lib/kdo/client.ts` is exactly this set. It cannot
call arbitrary endpoints.

## 6. Governed mutations (not used here)

Mutation and dispatch in KDO go through `dispatchGovernedCommand()`
(`POST /commands/{commandId}` with an `Idempotency-Key`) and the Action Kernel,
Guardian, approval gates, and KCPG policy. This app implements **no** mutation
path. It does not call `dispatchGovernedCommand`.

## 7. Adapter mapping in this app

- `src/lib/kdo/endpoints.ts` — KCPG origin policy (mirrors `kcpgEndpoint.ts`).
- `src/lib/kdo/session.ts` — session projection (mirrors `sessionContract.ts`).
- `src/lib/kdo/workspace.ts` — defensive workspace guard (mirrors
  `workspaceIsolation.ts`).
- `src/lib/kdo/client.ts` — verified-endpoint GET transport with the same
  headers and `credentials: 'include'`.
- `src/lib/kdo/adapters/*` — domain adapters returning typed
  `AdapterResult<T>` with explicit `not_connected` / `unauthorized` / `error`
  states.

The app deliberately does **not** import the KDO Zustand stores. It keeps a
narrow, local adapter state so it cannot accidentally write to or depend on
control-plane state it does not own.
