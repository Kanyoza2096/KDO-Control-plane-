/**
 * Classify transport and API failures without conflating authorization with
 * connectivity. An HTTP response proves the backend was reachable; only a
 * missing response (network error/timeout) or a 5xx response is a backend
 * availability failure.
 */

export type ApiFailureCategory =
  | 'network'
  | 'timeout'
  | 'server'
  | 'auth'
  | 'workspace_identity'
  | 'forbidden'
  | 'client'
  | 'unknown';

export interface ApiFailure {
  category: ApiFailureCategory;
  status: number | null;
  /** Stable short label for a status pill. */
  headline: string;
  /** Category label suitable for a disclosure row. */
  categoryLabel: string;
  /** Redacted, length-capped detail safe to render. */
  message: string;
  /** True only when the backend could not be reached or did not respond. */
  connectivity: boolean;
  /** Whether retrying the same request could plausibly succeed. */
  retryable: boolean;
}

const CATEGORY_LABELS: Record<ApiFailureCategory, string> = {
  network: 'CONNECTIVITY',
  timeout: 'TIMEOUT',
  server: 'SERVER ERROR',
  auth: 'AUTHENTICATION',
  workspace_identity: 'WORKSPACE IDENTITY',
  forbidden: 'PERMISSION',
  client: 'REQUEST REJECTED',
  unknown: 'UNKNOWN',
};

const TRUSTED_WORKSPACE_IDENTITY = /trusted[\s_-]*workspace[\s_-]*identity|workspace[\s_-]*identity (?:is )?(?:required|rejected|not accepted|invalid|missing)|missing workspace identity|workspace[\s_-]*id (?:is )?(?:required|missing|invalid|not accepted)|workspace context (?:is )?required/i;
const AUTHENTICATION_FAILURE = /unauthori[sz]ed|authentication required|not authenticated|session (?:is )?(?:expired|invalid|revoked)|sign in again/i;
const TIMEOUT_FAILURE = /timeout|timed out|deadline exceeded|request aborted|aborterror/i;
const NETWORK_FAILURE = /failed to fetch|networkerror|network request failed|network error|load failed|fetch failed|unreachable|offline|failed to connect|connection (?:refused|reset|failed)|econnrefused|econnreset|enotfound|socket hang up/i;

const SECRET_PATTERNS: Array<[RegExp, string]> = [
  [/\b(?:bearer|basic)\s+[A-Za-z0-9._~+/=-]{8,}/gi, '[credential redacted]'],
  [/\b(?:api[_-]?key|access[_-]?token|refresh[_-]?token|token|secret|password|signature|sig|authorization)\s*[:=]\s*[^\s,;&]+/gi, '[credential redacted]'],
  [/\b(?:workspace|tenant|account|user|principal|session|correlation|request|mission)[_-]?id\s*[:=]\s*[^\s,;&]+/gi, '[id redacted]'],
  [/\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/g, '[token redacted]'],
  [/\b[0-9a-f]{32,}\b/gi, '[credential redacted]'],
  [/\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi, '[id redacted]'],
  [/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[email redacted]'],
  [/https?:\/\/[^\s"'<>]+/gi, '[url redacted]'],
];

/** Remove credentials, signatures, URLs and opaque identifiers from a message. */
export function sanitizeFailureMessage(raw: unknown): string {
  if (raw == null) return '';
  let text = String(raw).replace(/\s+/g, ' ').trim();
  if (!text) return '';
  for (const [pattern, replacement] of SECRET_PATTERNS) text = text.replace(pattern, replacement);
  if (text.length > 240) text = `${text.slice(0, 237).trimEnd()}…`;
  return text;
}

function statusOf(error: unknown): number | null {
  if (!error || typeof error !== 'object') return null;
  const candidate = error as Record<string, any>;
  const values = [candidate.status, candidate.statusCode, candidate.response?.status];
  for (const value of values) {
    if (typeof value === 'number' && Number.isFinite(value)) return value;
  }
  return null;
}

function messageOf(error: unknown): string {
  if (typeof error === 'string') return error;
  if (!error || typeof error !== 'object') return '';
  const candidate = error as Record<string, any>;
  for (const value of [candidate.message, candidate.detail, candidate.error]) {
    if (typeof value === 'string' && value.trim()) return value;
  }
  return '';
}

function nameOf(error: unknown): string {
  return error && typeof error === 'object' && typeof (error as any).name === 'string' ? (error as any).name : '';
}

function failure(
  category: ApiFailureCategory,
  status: number | null,
  headline: string,
  message: string,
  connectivity: boolean,
  retryable: boolean,
): ApiFailure {
  return {
    category,
    status,
    headline,
    categoryLabel: CATEGORY_LABELS[category],
    message: sanitizeFailureMessage(message),
    connectivity,
    retryable,
  };
}

/**
 * Classify an ApiError, fetch rejection, timeout, or plain message.
 * Never claims connectivity for a failure that produced an HTTP response.
 */
export function classifyApiFailure(error: unknown): ApiFailure {
  const status = statusOf(error);
  const rawMessage = messageOf(error);
  const safeMessage = sanitizeFailureMessage(rawMessage);
  const signal = `${nameOf(error)} ${rawMessage}`;

  if (status === 401) {
    return failure(
      'auth',
      status,
      'Authentication required · HTTP 401',
      safeMessage || 'The session is not authenticated or has expired. Sign in again to refresh this view.',
      false,
      false,
    );
  }

  if (status === 403) {
    if (TRUSTED_WORKSPACE_IDENTITY.test(signal)) {
      return failure(
        'workspace_identity',
        status,
        'Workspace identity rejected · HTTP 403',
        `${safeMessage || 'A trusted workspace identity was not accepted for this request.'} This is an authorization/context failure, not a backend outage.`,
        false,
        false,
      );
    }
    return failure(
      'forbidden',
      status,
      'Permission denied · HTTP 403',
      safeMessage || 'The authenticated principal is not permitted to perform this request.',
      false,
      false,
    );
  }

  if (status === 408 || TIMEOUT_FAILURE.test(signal)) {
    return failure(
      'timeout',
      status,
      status === 408 ? 'Backend request timed out · HTTP 408' : 'Backend request timed out',
      safeMessage || 'The gateway did not respond before the request deadline. The outcome is unknown.',
      true,
      true,
    );
  }

  if (status !== null && status >= 500 && status <= 599) {
    return failure(
      'server',
      status,
      `Backend unavailable · HTTP ${status}`,
      'The gateway or an upstream service returned an error response. The backend was reachable.',
      true,
      true,
    );
  }

  if (status !== null && status >= 400) {
    return failure(
      'client',
      status,
      `Request rejected · HTTP ${status}`,
      safeMessage || 'The backend rejected the request. No further safe detail was supplied.',
      false,
      false,
    );
  }

  if (status === 0 || NETWORK_FAILURE.test(signal) || (nameOf(error) === 'TypeError' && /fetch|network|load/i.test(signal))) {
    return failure(
      'network',
      status,
      'Backend unreachable',
      safeMessage || 'No response was received from the gateway. This is a connectivity failure.',
      true,
      true,
    );
  }

  if (TRUSTED_WORKSPACE_IDENTITY.test(signal)) {
    return failure(
      'workspace_identity',
      status,
      'Workspace identity rejected',
      `${safeMessage || 'A trusted workspace identity was not accepted for this request.'} This is an authorization/context failure, not a backend outage.`,
      false,
      false,
    );
  }

  if (AUTHENTICATION_FAILURE.test(signal)) {
    return failure(
      'auth',
      status,
      'Authentication required',
      safeMessage || 'The session is not authenticated or has expired. Sign in again to refresh this view.',
      false,
      false,
    );
  }

  return failure(
    'unknown',
    status,
    'Request failed',
    safeMessage || 'The request failed without a classified response.',
    false,
    false,
  );
}
