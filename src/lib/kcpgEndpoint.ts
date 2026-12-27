/**
 * Browser-side KCPG endpoint policy.
 * Production endpoints are deployment configuration, never operator-controlled storage.
 */
function trimOrigin(value: string): string {
  return value.trim().replace(/\/+$/, '');
}

function isHttpOrigin(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:';
  } catch {
    return false;
  }
}

function parseHttpUrl(value: unknown): URL | null {
  if (typeof value !== 'string' || !value.trim()) return null;
  try {
    const url = new URL(value.trim().replace(/^wss?:\/\//i, (scheme) => (
      scheme.toLowerCase() === 'wss://' ? 'https://' : 'http://'
    )));
    return url.protocol === 'https:' || url.protocol === 'http:' ? url : null;
  } catch {
    return null;
  }
}

export function getKCPGOrigin(): string {
  // Socket endpoint is allowed to be configured explicitly. We still return
  // only its origin because Socket.IO path is fixed to /socket.io.
  const wsBase = typeof import.meta.env.VITE_KCPG_WS_BASE === 'string' ? import.meta.env.VITE_KCPG_WS_BASE.trim() : '';
  const wsUrl = parseHttpUrl(wsBase);
  if (wsUrl) return wsUrl.origin;

  // Priority 2: Use VITE_KCPG_REST_BASE (full URL with /api/v1)
  const restUrl = parseHttpUrl(import.meta.env.VITE_KCPG_REST_BASE);
  if (restUrl) return restUrl.origin;

  // Priority 3: Use VITE_KCPG_ORIGIN
  const configured = typeof import.meta.env.VITE_KCPG_ORIGIN === 'string'
    ? trimOrigin(import.meta.env.VITE_KCPG_ORIGIN)
    : '';
  if (configured && isHttpOrigin(configured)) return configured;

  // A same-origin gateway/reverse proxy is a valid deployment. More importantly,
  // do not throw while importing the module: that happens before React mounts and
  // turns a configuration mistake into an unexplained blank screen.
  if (typeof window !== 'undefined' && isHttpOrigin(window.location.origin)) {
    console.warn('[KCPG] No endpoint variable was supplied; using the current origin. Configure VITE_KCPG_* for a separate gateway.');
    return window.location.origin;
  }

  return 'http://127.0.0.1:3100';
}

/**
 * HTTP requests must use the REST gateway configuration, never the Socket.IO
 * endpoint. The WebSocket and REST gateways may intentionally have different
 * hosts in production.
 */
export function getKCPGRestOrigin(): string {
  const restUrl = parseHttpUrl(import.meta.env.VITE_KCPG_REST_BASE);
  if (restUrl) return restUrl.origin;

  const configured = typeof import.meta.env.VITE_KCPG_ORIGIN === 'string'
    ? trimOrigin(import.meta.env.VITE_KCPG_ORIGIN)
    : '';
  if (configured && isHttpOrigin(configured)) return new URL(configured).origin;

  if (typeof window !== 'undefined' && isHttpOrigin(window.location.origin)) {
    return window.location.origin;
  }

  return 'http://127.0.0.1:3100';
}

export function getKCPGRestBase(): string {
  const configured = parseHttpUrl(import.meta.env.VITE_KCPG_REST_BASE);
  if (configured) {
    const pathname = configured.pathname.replace(/\/+$/, '') || '/api/v1';
    return `${configured.origin}${pathname}`;
  }
  return `${getKCPGRestOrigin()}/api/v1`;
}

export function isAllowedKCPGUrl(value: string): boolean {
  try {
    const target = new URL(value, window.location.origin);
    const restOrigin = new URL(getKCPGRestOrigin());

    // Browser HTTP traffic is restricted to the configured REST gateway.
    if (target.origin === restOrigin.origin) return true;

    // Never permit the browser to bypass KCPG and call the private backend
    // origin directly. Backend services are reachable through the gateway only.
    if (import.meta.env.DEV && (target.hostname === 'localhost' || target.hostname === '127.0.0.1')) return true;

    return false;
  } catch {
    return false;
  }
}
