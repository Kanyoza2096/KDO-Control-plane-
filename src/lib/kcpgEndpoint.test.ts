import { afterEach, describe, expect, it, vi } from 'vitest';
import { getKCPGOrigin, getKCPGRestBase, getKCPGRestOrigin, isAllowedKCPGUrl } from './kcpgEndpoint';

describe('KCPG REST and WebSocket endpoint separation', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('keeps WebSocket origin separate while REST requests use the configured REST gateway', () => {
    vi.stubEnv('VITE_KCPG_WS_BASE', 'wss://socket-gateway.example.test/socket.io');
    vi.stubEnv('VITE_KCPG_REST_BASE', 'https://rest-gateway.example.test/api/v1');
    vi.stubEnv('VITE_KCPG_ORIGIN', 'https://fallback-gateway.example.test');
    vi.stubGlobal('window', { location: { origin: 'https://command-center.example.test' } });

    expect(getKCPGOrigin()).toBe('https://socket-gateway.example.test');
    expect(getKCPGRestOrigin()).toBe('https://rest-gateway.example.test');
    expect(getKCPGRestBase()).toBe('https://rest-gateway.example.test/api/v1');
  });

  it('allows only the REST gateway origin for browser HTTP requests', () => {
    vi.stubEnv('VITE_KCPG_WS_BASE', 'wss://socket-gateway.example.test/socket.io');
    vi.stubEnv('VITE_KCPG_REST_BASE', 'https://rest-gateway.example.test/api/v1');
    vi.stubEnv('VITE_KCPG_ORIGIN', 'https://fallback-gateway.example.test');
    vi.stubEnv('DEV', false);
    vi.stubGlobal('window', { location: { origin: 'https://command-center.example.test' } });

    expect(isAllowedKCPGUrl('https://rest-gateway.example.test/director/workload/runtime-key/enroll-and-verify')).toBe(true);
    expect(isAllowedKCPGUrl('https://socket-gateway.example.test/director/workload/runtime-key/enroll-and-verify')).toBe(false);
    expect(isAllowedKCPGUrl('https://fallback-gateway.example.test/director/workload/runtime-key/enroll-and-verify')).toBe(false);
    expect(isAllowedKCPGUrl('https://untrusted.example.test/director/workload/runtime-key/enroll-and-verify')).toBe(false);
  });

  it('does not fall back to the WebSocket host when REST base is absent', () => {
    vi.stubEnv('VITE_KCPG_WS_BASE', 'wss://socket-gateway.example.test/socket.io');
    vi.stubEnv('VITE_KCPG_REST_BASE', '');
    vi.stubEnv('VITE_KCPG_ORIGIN', '');
    vi.stubGlobal('window', { location: { origin: 'https://command-center.example.test' } });

    expect(getKCPGRestOrigin()).toBe('https://command-center.example.test');
    expect(getKCPGRestBase()).toBe('https://command-center.example.test/api/v1');
  });
});
