import { describe, expect, it } from 'vitest';
import { normalizeRestEndpoint, safeStorage, sanitizeHttpDiagnosticText } from './storeInternals';

describe('normalizeRestEndpoint', () => {
  it('returns empty string for blank input', () => {
    expect(normalizeRestEndpoint('')).toBe('');
    expect(normalizeRestEndpoint('   ')).toBe('');
  });

  it('appends /api/v1 to a bare origin', () => {
    expect(normalizeRestEndpoint('http://127.0.0.1:3100')).toBe('http://127.0.0.1:3100/api/v1');
  });

  it('downgrades websocket schemes to http(s) and appends /api/v1', () => {
    expect(normalizeRestEndpoint('ws://gateway:3100')).toBe('http://gateway:3100/api/v1');
    expect(normalizeRestEndpoint('wss://gateway')).toBe('https://gateway/api/v1');
  });

  it('strips a trailing slash before normalizing', () => {
    expect(normalizeRestEndpoint('https://gateway/')).toBe('https://gateway/api/v1');
  });

  it('does not double-append /api/v1', () => {
    expect(normalizeRestEndpoint('https://gateway/api/v1')).toBe('https://gateway/api/v1');
  });
});

describe('safeStorage (server / no-window guard)', () => {
  it('returns the fallback when storage is unavailable', () => {
    expect(safeStorage.getItem('k', 'fallback')).toBe('fallback');
  });

  it('reports failed writes and removals instead of throwing', () => {
    expect(safeStorage.setItem('k', { a: 1 })).toBe(false);
    expect(safeStorage.removeItem('k')).toBe(false);
  });
});

describe('sanitizeHttpDiagnosticText', () => {
  it('returns empty string for nullish input', () => {
    expect(sanitizeHttpDiagnosticText(null)).toBe('');
    expect(sanitizeHttpDiagnosticText(undefined)).toBe('');
  });

  it('redacts bearer credentials', () => {
    const out = sanitizeHttpDiagnosticText('Authorization: Bearer sk-live-abcdef123456');
    expect(out).toContain('[REDACTED]');
    expect(out).not.toContain('sk-live-abcdef123456');
  });

  it('redacts a bare bearer scheme token', () => {
    const out = sanitizeHttpDiagnosticText('request rejected, Bearer sk-live-abcdef123456');
    expect(out).toContain('Bearer [REDACTED]');
    expect(out).not.toContain('sk-live-abcdef123456');
  });

  it('redacts key=value credentials', () => {
    const out = sanitizeHttpDiagnosticText('failed x-api-key=SUPERSECRET99');
    expect(out).toContain('[REDACTED]');
    expect(out).not.toContain('SUPERSECRET99');
  });

  it('redacts JWTs', () => {
    const jwt = 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.abcdefghijklmnop';
    const out = sanitizeHttpDiagnosticText(`token ${jwt}`);
    expect(out).toContain('[REDACTED_JWT]');
    expect(out).not.toContain('eyJzdWIi');
  });

  it('strips control characters and caps length at 1000', () => {
    expect(sanitizeHttpDiagnosticText('a\u0000b')).toBe('a b');
    expect(sanitizeHttpDiagnosticText('x'.repeat(5000)).length).toBe(1000);
  });
});
