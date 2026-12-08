import { kdoRequest } from '../client';
import { normalizeGatewaySession, type GatewaySession } from '../session';
import type { AdapterResult } from '../contracts';

/**
 * Project the authoritative KCPG session. Only status=active is authenticated;
 * role/scopes/workspace are whatever KCPG reports, never inferred.
 */
export async function loadSession(): Promise<AdapterResult<GatewaySession>> {
  const result = await kdoRequest('/auth/session');
  if (result.status !== 'connected') return result;

  const session = normalizeGatewaySession(result.data);
  if (session.status !== 'active') {
    return {
      status: 'unauthorized',
      reason: `KCPG session status is "${session.status}". Sign in through the KDO control plane.`,
      source: result.source,
    };
  }

  return {
    status: 'connected',
    data: session,
    source: result.source,
    observedAt: result.observedAt,
  };
}
