/**
 * KDO read-only transport.
 *
 * Contract mirrors the reviewed KDO browser client:
 *  - requests go only to the configured KCPG origin;
 *  - cookies are sent with `credentials: 'include'`;
 *  - every request carries X-Correlation-ID and X-Control-Plane: kdo;
 *  - X-Workspace-ID is taken only from the gateway-bound session workspace.
 *
 * This client intentionally supports only an allowlist of endpoints verified in
 * the KDO source. It cannot be used to invent or probe arbitrary routes.
 */
import { getKcpRestBase, isAllowedKcpUrl, isKcpConfigured } from './endpoints';
import type { AdapterResult } from './contracts';

/**
 * Endpoints confirmed in the reviewed KDO control plane:
 *   src/lib/apiClient.ts — getSession, getDashboardLive, getSystemHealth,
 *   getDeepHealth, getTopology, getControlCommands, getCommandCenterReadModel.
 */
const VERIFIED_ENDPOINTS = new Set([
  '/auth/session',
  '/dashboard/live',
  '/system/health',
  '/health/deep',
  '/topology',
  '/commands',
  '/command-center/read-model',
]);

export interface KdoRequestOptions {
  /** Gateway-bound workspace id from the authoritative session. Never caller-supplied. */
  workspaceId?: string;
  signal?: AbortSignal;
}

function correlationId(): string {
  try {
    if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  } catch {
    // fall through
  }
  return `kdo-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

export function isVerifiedKdoEndpoint(path: string): boolean {
  return VERIFIED_ENDPOINTS.has(path);
}

export async function kdoRequest(path: string, options: KdoRequestOptions = {}): Promise<AdapterResult<unknown>> {
  if (!isVerifiedKdoEndpoint(path)) {
    return {
      status: 'not_connected',
      reason: `Endpoint ${path} is not in the verified KDO read allowlist.`,
    };
  }

  if (!isKcpConfigured()) {
    return {
      status: 'not_connected',
      reason: 'KCPG gateway endpoint is not configured. Set NEXT_PUBLIC_KCPG_REST_BASE or NEXT_PUBLIC_KCPG_ORIGIN.',
    };
  }

  const base = getKcpRestBase();
  const url = `${base}${path}`;
  if (!isAllowedKcpUrl(url)) {
    return {
      status: 'error',
      reason: 'KCPG endpoint policy rejected the request target.',
    };
  }

  const headers: Record<string, string> = {
    Accept: 'application/json',
    'X-Correlation-ID': correlationId(),
    'X-Control-Plane': 'kdo',
  };
  if (options.workspaceId) headers['X-Workspace-ID'] = options.workspaceId;

  let response: Response;
  try {
    response = await fetch(url, {
      method: 'GET',
      credentials: 'include',
      headers,
      signal: options.signal,
    });
  } catch (err) {
    return {
      status: 'error',
      reason: err instanceof Error ? err.message : 'Network request failed',
    };
  }

  const source = `KCPG GET ${path}`;

  if (response.status === 401) {
    return { status: 'unauthorized', reason: 'KCPG reported no active session.', source };
  }

  if (!response.ok) {
    return {
      status: 'error',
      reason: `KCPG returned HTTP ${response.status}.`,
      source,
      httpStatus: response.status,
    };
  }

  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    return { status: 'error', reason: 'KCPG returned a non-JSON response.', source };
  }

  try {
    const data = await response.json();
    return { status: 'connected', data, source, observedAt: new Date().toISOString() };
  } catch {
    return { status: 'error', reason: 'KCPG returned invalid JSON.', source };
  }
}
