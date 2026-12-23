/**
 * Pure utilities extracted from `useStore` so the store module stays focused
 * on state. Nothing here imports React or the store, which keeps these helpers
 * side-effect free and directly unit-testable.
 */

/** Metadata-only record of a frontend HTTP exchange (never a response body). */
export interface HttpLog {
  id: string;
  method: string;
  url: string;
  status: number | null;
  error: string;
  page: string;
  timestamp: string;
  durationMs?: number | null;
  contentType?: string | null;
  correlationId?: string | null;
}

/**
 * Normalize an operator-entered endpoint into an absolute REST base.
 * Accepts ws:// and wss:// inputs and guarantees a single `/api/v1` suffix.
 */
export function normalizeRestEndpoint(raw: string): string {
  let url = (raw || '').trim().replace(/\/+$/, '');
  if (!url) return '';
  url = url.replace(/^ws:\/\//i, 'http://').replace(/^wss:\/\//i, 'https://');
  if (!/\/api\/v1$/i.test(url)) url = `${url}/api/v1`;
  return url;
}

/** localStorage wrapper that never throws (SSR and private-mode safe). */
export const safeStorage = {
  getItem<T>(key: string, fallback: T): T {
    if (typeof window === 'undefined') return fallback;
    try {
      const item = localStorage.getItem(key);
      if (!item) return fallback;
      return JSON.parse(item) as T;
    } catch {
      return fallback;
    }
  },
  setItem<T>(key: string, value: T): boolean {
    if (typeof window === 'undefined') return false;
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  },
  removeItem(key: string): boolean {
    if (typeof window === 'undefined') return false;
    try {
      localStorage.removeItem(key);
      return true;
    } catch {
      return false;
    }
  },
};

/** Remove credentials, JWTs and control characters from diagnostic text. */
export function sanitizeHttpDiagnosticText(value: unknown): string {
  let text = typeof value === 'string' ? value : String(value ?? '');
  text = text
    .replace(/\bBearer\s+[^\s,;]+/gi, 'Bearer [REDACTED]')
    .replace(/(authorization|cookie|set-cookie|x-api-key|access[_-]?token|refresh[_-]?token|master[_-]?token)(\s*[:=]\s*)[^\s,;]+/gi, '$1$2[REDACTED]')
    .replace(/\beyJ[a-zA-Z0-9_-]{8,}\.[a-zA-Z0-9_-]{8,}\.[a-zA-Z0-9_-]{8,}\b/g, '[REDACTED_JWT]')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, ' ');
  return text.slice(0, 1000);
}
