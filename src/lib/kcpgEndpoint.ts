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

export function getKCPGOrigin(): string {
  // ✅ Priority 1: Use VITE_KCPG_REST_BASE (full URL with /api/v1)
  const restBase = import.meta.env.VITE_KCPG_REST_BASE;
  if (restBase) {
    try {
      const url = new URL(restBase);
      return url.origin;
    } catch {}
  }

  // ✅ Priority 2: Use VITE_KCPG_ORIGIN
  const configured = typeof import.meta.env.VITE_KCPG_ORIGIN === 'string'
    ? trimOrigin(import.meta.env.VITE_KCPG_ORIGIN)
    : '';
  if (configured && isHttpOrigin(configured)) return configured;

  // ✅ Priority 3: Hardcoded gateway URL
  return 'https://kanyoza-digital-organism-gateway.onrender.com';
}

export function getKCPGRestBase(): string {
  // ✅ Always include /api/v1
  return `${getKCPGOrigin()}/api/v1`;
}

export function isAllowedKCPGUrl(value: string): boolean {
  try {
    const target = new URL(value, window.location.origin);
    const origin = new URL(getKCPGOrigin());
    
    // Allow gateway origin
    if (target.origin === origin.origin) return true;
    
    // Allow localhost for dev
    if (target.hostname === 'localhost' || target.hostname === '127.0.0.1') return true;
    
    // Allow onrender.com domains
    if (target.hostname.endsWith('.onrender.com')) return true;
    
    return false;
  } catch {
    return false;
  }
}
