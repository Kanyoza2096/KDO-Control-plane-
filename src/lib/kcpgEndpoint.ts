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
  // ✅ Check for explicit gateway URL first
  const gatewayUrl = import.meta.env.VITE_KCPG_REST_BASE;
  if (gatewayUrl) {
    try {
      const url = new URL(gatewayUrl);
      return url.origin; // Returns https://kanyoza-digital-organism-gateway.onrender.com
    } catch {
      // Invalid URL, continue to fallback
    }
  }

  const configured = typeof import.meta.env.VITE_KCPG_ORIGIN === 'string'
    ? trimOrigin(import.meta.env.VITE_KCPG_ORIGIN)
    : '';
  
  if (configured && isHttpOrigin(configured)) {
    return configured;
  }

  // Fallback to hardcoded gateway URL
  return 'https://kanyoza-digital-organism-gateway.onrender.com';
}

export function getKCPGRestBase(): string {
  return `${getKCPGOrigin()}/api/v1`;
}

export function isAllowedKCPGUrl(value: string): boolean {
  try {
    const target = new URL(value, window.location.origin);
    const origin = new URL(getKCPGOrigin());
    
    // Allow requests to the gateway origin
    if (target.origin === origin.origin) return true;
    
    // Also allow requests to the frontend origin (for same-origin)
    if (target.origin === window.location.origin) return true;
    
    return false;
  } catch {
    return false;
  }
}
