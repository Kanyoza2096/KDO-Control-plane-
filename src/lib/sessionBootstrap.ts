/**
 * Canonical classification of the boot-time GET /auth/session result.
 *
 * KCPG answers 401 when the browser holds no live HttpOnly session cookie
 * (status=disconnected). That is an ordinary unauthenticated/expired browser,
 * so it must fall through to LoginPage. Only a result that proves the gateway
 * itself is unusable (5xx, timeout, network failure, malformed payload) keeps
 * the retryable Authentication Error screen.
 *
 * Authorization is never inferred here: an unauthenticated browser projects a
 * disconnected/expired credential with no scopes, never a privilege upgrade.
 */
import { classifyApiFailure, sanitizeFailureMessage } from './apiFailure';
import {
  isGatewaySessionStatus,
  normalizeGatewaySession,
  type GatewayRole,
  type GatewaySession,
  type GatewaySessionStatus,
} from './sessionContract';

export type InactiveGatewaySessionStatus = Exclude<GatewaySessionStatus, 'active'>;

export type BootstrapAuthOutcome =
  | { kind: 'active'; session: GatewaySession }
  | { kind: 'inactive'; session: GatewaySession; reason: InactiveGatewaySessionStatus }
  | { kind: 'error'; message: string; retryable: boolean };

export interface BootstrapCredentialProjection {
  status: GatewaySessionStatus;
  scopes?: string[];
  role?: GatewayRole;
  workspaceId?: string;
  principalId?: string;
}

export interface BootstrapAuthProjection {
  isAuthenticated: boolean;
  authError: string | null;
  /** Null when the gateway state is unknown: a transport failure must not mint a logout. */
  credentialSession: BootstrapCredentialProjection | null;
}

const MALFORMED_SESSION_MESSAGE = 'The gateway returned an unrecognized session response.';
const UNREACHABLE_GATEWAY_MESSAGE = 'Unable to reach the gateway';

/** Boot watchdog: the gateway produced no answer within the boot budget. */
export class BootstrapTimeoutError extends Error {
  constructor(message = 'Gateway did not respond within 15s') {
    super(message);
    this.name = 'TimeoutError';
  }
}

function httpStatusOf(error: unknown): number | null {
  if (!error || typeof error !== 'object') return null;
  const candidate = error as Record<string, any>;
  for (const value of [candidate.status, candidate.statusCode, candidate.response?.status]) {
    if (typeof value === 'number' && Number.isFinite(value)) return value;
  }
  return null;
}

function declaredStatus(payload: unknown): GatewaySessionStatus | null {
  if (!payload || typeof payload !== 'object') return null;
  const status = (payload as Record<string, unknown>).status;
  return isGatewaySessionStatus(status) ? status : null;
}

/** A 2xx GET /auth/session body. A body without a canonical status is malformed, not a logout. */
export function classifyBootstrapSession(payload: unknown): BootstrapAuthOutcome {
  const status = declaredStatus(payload);
  if (!status) {
    return { kind: 'error', message: MALFORMED_SESSION_MESSAGE, retryable: true };
  }

  const session = normalizeGatewaySession(payload);
  return status === 'active'
    ? { kind: 'active', session }
    : { kind: 'inactive', session, reason: status };
}

/** A thrown GET /auth/session failure. Only HTTP 401 means "no session". */
export function classifyBootstrapSessionFailure(error: unknown): BootstrapAuthOutcome {
  if (httpStatusOf(error) === 401) {
    // The body of a 401 may name the canonical reason; anything else is an
    // expired session. A 401 can never yield an active projection.
    const reported = declaredStatus((error as Record<string, any> | null)?.data);
    const reason: InactiveGatewaySessionStatus = reported && reported !== 'active' ? reported : 'expired';
    return { kind: 'inactive', session: { status: reason, scopes: [] }, reason };
  }

  const failure = classifyApiFailure(error);
  const message = sanitizeFailureMessage(error instanceof Error ? error.message : '');
  return { kind: 'error', message: message || UNREACHABLE_GATEWAY_MESSAGE, retryable: failure.retryable };
}

export function projectBootstrapAuth(outcome: BootstrapAuthOutcome): BootstrapAuthProjection {
  if (outcome.kind === 'error') {
    return { isAuthenticated: false, authError: outcome.message, credentialSession: null };
  }

  if (outcome.kind === 'active') {
    return {
      isAuthenticated: true,
      authError: null,
      credentialSession: {
        status: 'active',
        scopes: outcome.session.scopes,
        role: outcome.session.role,
        workspaceId: outcome.session.workspaceId,
        principalId: outcome.session.principalId,
      },
    };
  }

  return {
    isAuthenticated: false,
    authError: null,
    credentialSession: { status: outcome.reason, scopes: [] },
  };
}
