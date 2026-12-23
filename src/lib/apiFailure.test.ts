import { describe, it, expect } from 'vitest';
import { classifyApiFailure, sanitizeFailureMessage } from './apiFailure';

/**
 * Pins the truth-layer contract for failure classification:
 *  - An HTTP response proves the backend was reachable, so it is never
 *    reported as a connectivity failure.
 *  - Only a missing response (network/timeout) or a 5xx is a backend
 *    availability failure.
 *  - Authorization/context failures are never conflated with outages.
 */
describe('classifyApiFailure', () => {
  it('treats HTTP 401 as an authentication failure, not connectivity', () => {
    const f = classifyApiFailure({ status: 401 });
    expect(f.category).toBe('auth');
    expect(f.connectivity).toBe(false);
    expect(f.retryable).toBe(false);
  });

  it('treats a generic HTTP 403 as a permission failure, not connectivity', () => {
    const f = classifyApiFailure({ status: 403, message: 'nope' });
    expect(f.category).toBe('forbidden');
    expect(f.connectivity).toBe(false);
    expect(f.retryable).toBe(false);
  });

  it('classifies a 403 workspace-identity rejection separately from a plain 403', () => {
    const f = classifyApiFailure({ status: 403, message: 'trusted workspace identity required' });
    expect(f.category).toBe('workspace_identity');
    expect(f.connectivity).toBe(false);
    expect(f.retryable).toBe(false);
  });

  it('treats HTTP 5xx as a reachable-but-unavailable backend (connectivity, retryable)', () => {
    const f = classifyApiFailure({ status: 503 });
    expect(f.category).toBe('server');
    expect(f.connectivity).toBe(true);
    expect(f.retryable).toBe(true);
    expect(f.status).toBe(503);
  });

  it('keeps 4xx client errors non-retryable and non-connectivity', () => {
    const f = classifyApiFailure({ status: 422, message: 'bad payload' });
    expect(f.category).toBe('client');
    expect(f.connectivity).toBe(false);
    expect(f.retryable).toBe(false);
  });

  it('treats HTTP 408 and timeout messages as retryable timeouts', () => {
    expect(classifyApiFailure({ status: 408 }).category).toBe('timeout');
    const f = classifyApiFailure(new Error('request aborted'));
    expect(f.category).toBe('timeout');
    expect(f.connectivity).toBe(true);
    expect(f.retryable).toBe(true);
  });

  it('classifies status 0 as a network failure', () => {
    const f = classifyApiFailure({ status: 0 });
    expect(f.category).toBe('network');
    expect(f.connectivity).toBe(true);
    expect(f.retryable).toBe(true);
  });

  it('classifies a fetch TypeError as a network failure', () => {
    const err = new TypeError('Failed to fetch');
    const f = classifyApiFailure(err);
    expect(f.category).toBe('network');
    expect(f.connectivity).toBe(true);
  });

  it('classifies an unauthenticated message without a status as auth', () => {
    expect(classifyApiFailure('session expired, please sign in again').category).toBe('auth');
  });

  it('falls back to unknown without inventing connectivity', () => {
    const f = classifyApiFailure({ message: 'something odd happened' });
    expect(f.category).toBe('unknown');
    expect(f.connectivity).toBe(false);
    expect(f.retryable).toBe(false);
  });
});

describe('sanitizeFailureMessage', () => {
  it('redacts bearer credentials', () => {
    const out = sanitizeFailureMessage('Authorization: Bearer superSecretToken123');
    expect(out).not.toContain('superSecretToken123');
  });

  it('redacts key=value secrets', () => {
    const out = sanitizeFailureMessage('api_key=abcdef123456 failed');
    expect(out).not.toContain('abcdef123456');
  });

  it('redacts URLs and emails', () => {
    const out = sanitizeFailureMessage('call https://internal.example.com/x from ops@example.com');
    expect(out).not.toContain('internal.example.com');
    expect(out).not.toContain('ops@example.com');
  });

  it('redacts UUIDs and long hex identifiers', () => {
    const out = sanitizeFailureMessage('trace 550e8400-e29b-41d4-a716-446655440000 and aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa');
    expect(out).not.toContain('550e8400-e29b-41d4-a716-446655440000');
    expect(out).not.toContain('aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa');
  });

  it('caps length and handles nullish input', () => {
    expect(sanitizeFailureMessage(null)).toBe('');
    const long = sanitizeFailureMessage('x'.repeat(1000));
    expect(long.length).toBeLessThanOrEqual(240);
    expect(long.endsWith('…')).toBe(true);
  });
});
