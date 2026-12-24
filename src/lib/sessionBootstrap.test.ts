import { describe, it, expect } from 'vitest';
import {
  BootstrapTimeoutError,
  classifyBootstrapSession,
  classifyBootstrapSessionFailure,
  projectBootstrapAuth,
} from './sessionBootstrap';

/**
 * Pins the boot-auth contract behind the Command Center defect:
 * KCPG answers GET /auth/session with 401 when the browser holds no live
 * HttpOnly session (status=disconnected). That is an ordinary unauthenticated
 * browser and must fall through to LoginPage. Only a result that proves the
 * gateway is unusable (5xx, timeout, network failure, malformed payload) keeps
 * the retryable Authentication Error screen.
 */

// Shape mirrors src/store/useStore.ts APIError (name/status/statusText/data).
class ApiError extends Error {
  constructor(public status: number, public statusText: string, public data?: unknown) {
    super(`API Error ${status}: ${statusText}`);
    this.name = 'APIError';
  }
}

describe('bootstrap 401 is an unauthenticated session, not a fatal error', () => {
  it('projects the gateway disconnected status and shows LoginPage', () => {
    const outcome = classifyBootstrapSessionFailure(
      new ApiError(401, 'Unauthorized', { status: 'disconnected' })
    );

    expect(outcome.kind).toBe('inactive');
    const projection = projectBootstrapAuth(outcome);
    expect(projection.isAuthenticated).toBe(false);
    // The Authentication Error screen renders only when authError is set.
    expect(projection.authError).toBeNull();
    expect(projection.credentialSession).toEqual({ status: 'disconnected', scopes: [] });
  });

  it('treats a bare 401 without a body as an expired session', () => {
    const projection = projectBootstrapAuth(classifyBootstrapSessionFailure(new ApiError(401, 'Unauthorized')));
    expect(projection.isAuthenticated).toBe(false);
    expect(projection.authError).toBeNull();
    expect(projection.credentialSession).toEqual({ status: 'expired', scopes: [] });
  });

  it('never projects an active session or scopes from a 401 body', () => {
    const outcome = classifyBootstrapSessionFailure(
      new ApiError(401, 'Unauthorized', { status: 'active', role: 'owner', scopes: ['control.write'] })
    );
    const projection = projectBootstrapAuth(outcome);
    expect(projection.isAuthenticated).toBe(false);
    expect(projection.credentialSession).toEqual({ status: 'expired', scopes: [] });
  });

  it('recognizes a statusCode-shaped 401 (and any 401 payload) as unauthenticated', () => {
    const outcome = classifyBootstrapSessionFailure({ statusCode: 401, data: { status: 'expired' } });
    expect(outcome.kind).toBe('inactive');
    expect(projectBootstrapAuth(outcome).credentialSession).toEqual({ status: 'expired', scopes: [] });
  });
});

describe('bootstrap failures that must stay retryable errors', () => {
  it('keeps HTTP 5xx as a retryable Authentication Error', () => {
    const outcome = classifyBootstrapSessionFailure(new ApiError(503, 'Service Unavailable'));
    expect(outcome.kind).toBe('error');
    if (outcome.kind !== 'error') return;
    expect(outcome.retryable).toBe(true);
    expect(outcome.message).toContain('503');
    const projection = projectBootstrapAuth(outcome);
    expect(projection.isAuthenticated).toBe(false);
    expect(projection.authError).toBeTruthy();
    // A transport failure must not mint a logout or clear authority.
    expect(projection.credentialSession).toBeNull();
  });

  it('keeps a network failure retryable and does not treat it as a logout', () => {
    const outcome = classifyBootstrapSessionFailure(new TypeError('Failed to fetch'));
    expect(outcome.kind).toBe('error');
    if (outcome.kind !== 'error') return;
    expect(outcome.retryable).toBe(true);
    expect(projectBootstrapAuth(outcome).authError).toBeTruthy();
  });

  it('keeps the boot watchdog timeout retryable', () => {
    const outcome = classifyBootstrapSessionFailure(new BootstrapTimeoutError());
    expect(outcome.kind).toBe('error');
    if (outcome.kind !== 'error') return;
    expect(outcome.retryable).toBe(true);
    expect(projectBootstrapAuth(outcome).authError).toContain('did not respond');
  });

  it('does not special-case other HTTP failures as "no session"', () => {
    const outcome = classifyBootstrapSessionFailure(new ApiError(403, 'Forbidden'));
    expect(outcome.kind).toBe('error');
    expect(projectBootstrapAuth(outcome).authError).toBeTruthy();
  });

  it('treats a 2xx body without a canonical status as malformed, not a logout', () => {
    for (const payload of [null, undefined, {}, { status: 'signedin' }, 'active', 42]) {
      const outcome = classifyBootstrapSession(payload);
      expect(outcome.kind).toBe('error');
      if (outcome.kind !== 'error') continue;
      expect(outcome.retryable).toBe(true);
      expect(projectBootstrapAuth(outcome).authError).toBeTruthy();
    }
  });
});

describe('bootstrap session projection for resolved gateway answers', () => {
  it('projects an active gateway session with its role, scopes and workspace', () => {
    const outcome = classifyBootstrapSession({
      status: 'active',
      role: 'operator',
      scopes: ['control.read'],
      workspaceId: 'ws-1',
      principalId: 'principal-1',
    });

    expect(outcome.kind).toBe('active');
    const projection = projectBootstrapAuth(outcome);
    expect(projection.isAuthenticated).toBe(true);
    expect(projection.authError).toBeNull();
    expect(projection.credentialSession).toEqual({
      status: 'active',
      scopes: ['control.read'],
      role: 'operator',
      workspaceId: 'ws-1',
      principalId: 'principal-1',
    });
  });

  it('routes a resolved non-active gateway session to LoginPage', () => {
    const projection = projectBootstrapAuth(classifyBootstrapSession({ status: 'disconnected', scopes: [] }));
    expect(projection.isAuthenticated).toBe(false);
    expect(projection.authError).toBeNull();
    expect(projection.credentialSession).toEqual({ status: 'disconnected', scopes: [] });
  });

  it('does not upgrade unknown authorization from an inactive payload', () => {
    const projection = projectBootstrapAuth(
      classifyBootstrapSession({ status: 'expired', role: 'owner', scopes: ['control.write'], workspaceId: 'ws-1' })
    );
    expect(projection.isAuthenticated).toBe(false);
    expect(projection.credentialSession).toEqual({ status: 'expired', scopes: [] });
  });
});
