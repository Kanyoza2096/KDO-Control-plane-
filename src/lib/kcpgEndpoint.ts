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
  const configured = typeof import.meta.env.VITE_KCPG_ORIGIN === 'string'
    ? trimOrigin(import.meta.env.VITE_KCPG_ORIGIN)
    : '';
  if (configured && isHttpOrigin(configured)) return configured;
  return window.location.origin;
}

export function getKCPGRestBase(): string {
  return `${getKCPGOrigin()}/api/v1`;
}

export function isAllowedKCPGUrl(value: string): boolean {
  try {
    const target = new URL(value, window.location.origin);
    const origin = new URL(getKCPGOrigin());
    if (target.origin !== origin.origin) return false;
    return target.protocol === origin.protocol && target.hostname === origin.hostname;
  } catch {
    return false;
  }
}
