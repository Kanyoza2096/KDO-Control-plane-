# KDO Control Plane 2.25.0 — Release Gate

> Release convergence: all state-changing UI actions must use the governed KCPG command path. Legacy direct mutation endpoints are intentionally not callable from the Command Center store.

## Required

1. `npm ci`
2. `npm run typecheck`
3. `npm run build`
4. `npm run test:contracts`
5. Configure `REMOTE_BACKEND_URL` and `CONTROL_SESSION_SECRET` in the deployment secret manager.
6. Configure `CONTROL_PLANE_ROLE` and least-privilege `CONTROL_PLANE_SCOPES`.
7. Verify HTTPS/WSS and `Secure` cookies in production.
8. Run a live probe with `SMOKE_BASE_URL` and `SMOKE_TOKEN` only in CI/secret storage.
9. Confirm production navigation contains no experimental/demo-only pages.
10. Confirm backend telemetry endpoints return authoritative values.

## Security acceptance

- No privileged credential is persisted in browser storage.
- Browser REST requests use the gateway session cookie.
- Browser WebSocket frames never contain the upstream credential.
- Gateway injects the upstream credential server-side.
- Dangerous commands require `control.admin` or a narrower action scope.
- Correlation IDs and workspace context are propagated upstream.
- Backend failures render as unknown/disconnected rather than simulated health.
