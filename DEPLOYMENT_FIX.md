# KDO Control Center + KCPG deployment

The Control Center is a browser frontend. The KCPG gateway is a separate
service. Deploy both services and point the frontend build at the public
gateway URL.

## Frontend build variables

Set these in the frontend deployment environment **before** running
`npm run build`:

```env
VITE_KCPG_ORIGIN=https://<your-kcpg-gateway>
VITE_KCPG_REST_BASE=https://<your-kcpg-gateway>/api/v1
VITE_KCPG_WS_BASE=https://<your-kcpg-gateway>/socket.io
```

Do not put gateway secrets in the frontend. If all variables are omitted, the
frontend now falls back to its current origin so it can render a useful login
or connection error instead of failing during JavaScript module evaluation.
That fallback only works when a reverse proxy exposes the gateway at the same
origin.

## Gateway production variables

Configure these on KCPG, not on the frontend:

```env
NODE_ENV=production
PORT=10000
PYTHON_CORE_BASE_URL=https://<your-python-core>
PYTHON_SERVICE_TOKEN=<strong-random-service-token>
REDIS_URL=redis://<your-redis>
REDIS_REQUIRED=true
PROXY_ENABLED=false
JWT_SECRET=<strong-random-jwt-secret>
CORS_ORIGINS=https://<your-frontend>
COOKIE_SAME_SITE=none
AUTH_DISABLED=false
METRICS_SCRAPE_TOKEN=<strong-random-metrics-token>
CONTROL_PLANE_EMAIL=<operator-email>
CONTROL_PLANE_PASSWORD_HASH=<scrypt-password-hash>
CONTROL_PLANE_WORKSPACES=<workspace-id>
PYTHON_EVENT_SIGNING_SECRET=<strong-random-signing-secret>
REQUIRE_EVENT_SIGNATURE=true
```

Use HTTPS for both services. `COOKIE_SAME_SITE=none` requires the gateway
cookie to be secure, which the gateway enables automatically in production.

## Verification order

1. Open `https://<your-kcpg-gateway>/health/live`. It must return HTTP 200
   JSON.
2. Build and deploy the frontend with the three `VITE_KCPG_*` variables.
3. In browser DevTools, confirm `GET /api/v1/auth/session` reaches KCPG, not
   the frontend static server.
4. Confirm Socket.IO connects to `/socket.io` after login.
5. If the browser reports a CORS preflight error, confirm the frontend origin
   exactly matches `CORS_ORIGINS`, including scheme and port.
