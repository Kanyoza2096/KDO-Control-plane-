import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { classifyApiFailure } from './apiFailure';

/**
 * Regression coverage for the browser-side Director transport:
 *  - `/director/...` calls must go to the REST Gateway origin, never the WS host.
 *  - A `fetch` rejection (browser `TypeError: Failed to fetch`) must surface as a
 *    classified transport failure with method/path/correlation context and no
 *    host/secret leakage.
 */
vi.mock('../store/useStore', () => ({
  useStore: {
    getState: () => ({
      restEndpoint: '',
      workspaceId: 'ws-test',
      currentPage: 'director',
      setCredentialSession: () => {},
    }),
  },
}));

const REST_BASE = 'https://rest.gateway.example.com/api/v1';
const WS_BASE = 'wss://ws.realtime.example.com';
const REST_ORIGIN = 'https://rest.gateway.example.com';

beforeEach(() => {
  vi.stubEnv('VITE_KCPG_REST_BASE', REST_BASE);
  vi.stubEnv('VITE_KCPG_WS_BASE', WS_BASE);
  // isAllowedKCPGUrl resolves relative URLs against the page origin.
  vi.stubGlobal('window', { location: { origin: 'https://command-center.example.com' } });
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.resetModules();
});

async function loadApiClient() {
  // apiClient caches the REST base at import time, so re-import after stubbing.
  vi.resetModules();
  return import('./apiClient');
}

describe('Director HTTP transport', () => {
  it('sends runtime key enrollment to the REST Gateway origin, not the WS origin', async () => {
    const fetchMock = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'));
    vi.stubGlobal('fetch', fetchMock);

    const { api } = await loadApiClient();
    await expect(api.enrollDirectorRuntimeWorkloadKey({ reason: 'rotation-check' })).rejects.toBeTruthy();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`${REST_ORIGIN}/director/workload/runtime-key/enroll-and-verify`);
    expect(String(url)).not.toContain('ws.realtime.example.com');
    expect(init.method).toBe('POST');
    expect(init.credentials).toBe('include');
    const headers = init.headers as Record<string, string>;
    expect(headers['X-Correlation-ID']).toBeTruthy();
    expect(headers['X-Workspace-ID']).toBe('ws-test');
    expect(headers['X-Control-Plane']).toBe('kdo');
  });

  it('reports a fetch rejection as a classified transport failure with method/path/correlation', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));

    const { api, ApiError } = await loadApiClient();
    let caught: any;
    try {
      await api.enrollDirectorRuntimeWorkloadKey({ reason: 'rotation-check' });
    } catch (error) {
      caught = error;
    }

    expect(caught).toBeInstanceOf(ApiError);
    expect(caught.status).toBe(0);
    expect(caught.method).toBe('POST');
    expect(caught.path).toBe('/director/workload/runtime-key/enroll-and-verify');
    expect(caught.correlationId).toBeTruthy();
    expect(caught.message).toContain('Network/CORS/transport failure');
    expect(caught.message).toContain('POST /director/workload/runtime-key/enroll-and-verify');
    expect(caught.message).toContain(caught.correlationId);
    // The deployment host must not leak into UI-facing diagnostics.
    expect(caught.message).not.toContain('rest.gateway.example.com');

    const failure = classifyApiFailure(caught);
    expect(failure.category).toBe('network');
    expect(failure.connectivity).toBe(true);
    expect(failure.retryable).toBe(true);
  });
});
