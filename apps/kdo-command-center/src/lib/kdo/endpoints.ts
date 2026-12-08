/**
 * Browser-side KCPG endpoint policy for KDO Command Center.
 *
 * Mirrors the reviewed KDO control-plane policy: the browser is never a direct
 * backend client. KCPG is the sole browser-facing authority boundary. Only the
 * configured gateway origin is trusted; arbitrary hosts are rejected.
 *
 * Endpoints are deployment configuration compiled into the browser bundle and
 * must never contain secrets.
 */

const RAW_REST_BASE = (process.env.NEXT_PUBLIC_KCPG_REST_BASE || '').trim();
const RAW_ORIGIN = (process.env.NEXT_PUBLIC_KCPG_ORIGIN || '').trim();
const RAW_WS_BASE = (process.env.NEXT_PUBLIC_KCPG_WS_BASE || '').trim();

function parseHttpUrl(value: unknown): URL | null {
  if (typeof value !== 'string' || !value.trim()) return null;
  try {
    const url = new URL(value.trim().replace(/^wss?:\/\//i, (scheme) =>
      scheme.toLowerCase() === 'wss://' ? 'https://' : 'http://',
    ));
    return url.protocol === 'https:' || url.protocol === 'http:' ? url : null;
  } catch {
    return null;
  }
}

function trimOrigin(value: string): string {
  return value.trim().replace(/\/+$/, '');
}

export function isKcpConfigured(): boolean {
  return Boolean(parseHttpUrl(RAW_WS_BASE) || parseHttpUrl(RAW_REST_BASE) || parseHttpUrl(RAW_ORIGIN));
}

export function getKcpOrigin(): string {
  const wsUrl = parseHttpUrl(RAW_WS_BASE);
  if (wsUrl) return wsUrl.origin;

  const restUrl = parseHttpUrl(RAW_REST_BASE);
  if (restUrl) return restUrl.origin;

  const configured = RAW_ORIGIN ? trimOrigin(RAW_ORIGIN) : '';
  if (configured && parseHttpUrl(configured)) return configured;

  // No gateway configured. Return an empty string rather than guessing a host;
  // callers check isKcpConfigured() before fetching.
  return '';
}

export function getKcpRestBase(): string {
  const configured = parseHttpUrl(RAW_REST_BASE);
  if (configured) {
    const pathname = configured.pathname.replace(/\/+$/, '') || '/api/v1';
    return `${configured.origin}${pathname}`;
  }
  const origin = getKcpOrigin();
  return origin ? `${origin}/api/v1` : '';
}

export function isAllowedKcpUrl(value: string): boolean {
  try {
    if (typeof window === 'undefined') return false;
    const target = new URL(value, window.location.origin);
    const origin = getKcpOrigin();
    if (!origin) return false;
    if (target.origin === new URL(origin).origin) return true;
    // Localhost is a development-only exception, matching KDO policy.
    if (process.env.NODE_ENV !== 'production'
      && (target.hostname === 'localhost' || target.hostname === '127.0.0.1')) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}
