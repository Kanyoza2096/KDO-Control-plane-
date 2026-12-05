/**
 * In-memory, read-only observer for successful KCPG responses.
 * Payloads are never persisted. Sensitive fields are redacted before retention.
 */
export interface BackendPayloadRecord {
  id: string;
  endpoint: string;
  pageId?: string;
  method: string;
  status: number;
  capturedAt: string;
  contentType: string;
  correlationId?: string;
  payload: unknown;
  byteLength: number;
  truncated: boolean;
}

type Listener = () => void;
const MAX_RECORDS = 60;
const MAX_PAYLOAD_CHARS = 220_000;
const SECRET_KEY = /(authorization|cookie|password|passwd|secret|token|api[_-]?key|access[_-]?key|private[_-]?key|credential|client[_-]?secret|refresh[_-]?token|session[_-]?id)/i;
const records: BackendPayloadRecord[] = [];
let snapshot: readonly BackendPayloadRecord[] = [];
const listeners = new Set<Listener>();
let sequence = 0;

function notify() { snapshot = records.slice(); for (const listener of listeners) listener(); }

function safeEndpoint(endpoint: string): string {
  // Do not retain query-string values: endpoints may contain identifiers or secrets.
  const clean = endpoint.split('?')[0].replace(/https?:\/\/[^/]+/i, '');
  return clean.slice(0, 240) || '/';
}

export function sanitizeBackendPayload(value: unknown, depth = 0, seen = new WeakSet<object>()): unknown {
  if (depth > 12) return '[depth limit]';
  if (value === null || typeof value === 'boolean' || typeof value === 'number') return value;
  if (typeof value === 'string') {
    const redacted = value
      .replace(/Bearer\s+[A-Za-z0-9._~+\/-]+=*/gi, 'Bearer [REDACTED]')
      .replace(/(password|secret|api[_-]?key|access[_-]?token|refresh[_-]?token|client[_-]?secret)\s*[:=]\s*[^\s,;]+/gi, '$1=[REDACTED]')
      .replace(/\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{8,}\b/g, '[REDACTED JWT]');
    return redacted.length > 12_000 ? `${redacted.slice(0, 12_000)}…[string truncated]` : redacted;
  }
  if (typeof value !== 'object') return String(value);
  if (seen.has(value as object)) return '[circular reference]';
  seen.add(value as object);
  if (Array.isArray(value)) return value.slice(0, 250).map((item) => sanitizeBackendPayload(item, depth + 1, seen)).concat(value.length > 250 ? [`[${value.length - 250} additional items omitted]`] : []);
  const result: Record<string, unknown> = {};
  for (const [key, child] of Object.entries(value as Record<string, unknown>).slice(0, 500)) {
    result[key] = SECRET_KEY.test(key) ? '[REDACTED]' : sanitizeBackendPayload(child, depth + 1, seen);
  }
  return result;
}

export function recordBackendPayload(input: {
  endpoint: string; pageId?: string; method: string; status: number; contentType?: string; correlationId?: string; payload: unknown;
}): void {
  const endpoint = safeEndpoint(input.endpoint);
  // Session/auth responses are intentionally not retained in this diagnostic surface.
  if (/\/(auth|session|login|logout)(\/|$)/i.test(endpoint)) return;
  // OAuth start responses carry a one-time state inside Google's authorization URL.
  if (/\/email-triage\/oauth\/start$/i.test(endpoint)) return;
  let payload = sanitizeBackendPayload(input.payload);
  let serialized = '';
  try { serialized = JSON.stringify(payload); } catch { serialized = '"[unserializable payload]"'; }
  const originalBytes = serialized.length;
  let truncated = false;
  if (serialized.length > MAX_PAYLOAD_CHARS) {
    payload = {
      _payload_truncated: true,
      _reason: `Sanitized response exceeded ${MAX_PAYLOAD_CHARS} characters; inspect endpoint with a targeted query for the full record.`,
      _preview: serialized.slice(0, MAX_PAYLOAD_CHARS),
    };
    truncated = true;
  }
  records.unshift({
    id: `payload-${Date.now()}-${++sequence}`,
    endpoint,
    pageId: typeof input.pageId === 'string' && /^[a-z0-9-]{1,100}$/i.test(input.pageId) ? input.pageId : undefined,
    method: input.method.toUpperCase(),
    status: input.status,
    capturedAt: new Date().toISOString(),
    contentType: input.contentType || 'unknown',
    correlationId: input.correlationId,
    payload,
    byteLength: originalBytes,
    truncated,
  });
  if (records.length > MAX_RECORDS) records.length = MAX_RECORDS;
  notify();
}

export function getBackendPayloadRecords(): readonly BackendPayloadRecord[] { return snapshot; }
export function subscribeBackendPayloads(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
export function clearBackendPayloadRecords(): void { records.length = 0; notify(); }
