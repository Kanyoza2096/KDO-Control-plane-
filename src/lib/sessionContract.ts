/**
 * Authoritative KCPG session contract.
 *
 * The browser may project this contract, but it may not manufacture identity,
 * role, scopes, or workspace authority. A live session is authenticated only
 * when KCPG explicitly reports status=active. Authorization readiness is a
 * separate predicate because some platform operations are workspace-free.
 */
export type GatewaySessionStatus = 'active' | 'expired' | 'revoked' | 'disconnected' | 'unknown';
export type GatewayRole = 'viewer' | 'operator' | 'owner' | 'admin';

export interface GatewaySession {
  status: GatewaySessionStatus;
  scopes: string[];
  role?: GatewayRole;
  workspaceId?: string;
  userId?: string;
  /** Verified KCPG JWT subject from GET /auth/session; identity metadata only, never authority. */
  principalId?: string;
  observedAt?: string;
  evidenceFingerprint?: string;
}

const ROLES = new Set<GatewayRole>(['viewer', 'operator', 'owner', 'admin']);
const STATUSES = new Set<GatewaySessionStatus>(['active', 'expired', 'revoked', 'disconnected', 'unknown']);

export function isGatewaySessionStatus(value: unknown): value is GatewaySessionStatus {
  return STATUSES.has(value as GatewaySessionStatus);
}

export function normalizeGatewaySession(raw: unknown): GatewaySession {
  const source = raw && typeof raw === 'object' ? raw as Record<string, unknown> : {};
  const status = STATUSES.has(source.status as GatewaySessionStatus)
    ? source.status as GatewaySessionStatus
    : 'unknown';
  const scopes = Array.isArray(source.scopes)
    ? source.scopes.filter((value): value is string => typeof value === 'string' && value.trim().length > 0)
    : [];
  const role = ROLES.has(source.role as GatewayRole) ? source.role as GatewayRole : undefined;
  const workspaceId = typeof source.workspaceId === 'string' && source.workspaceId.trim()
    ? source.workspaceId.trim()
    : undefined;
  const userId = typeof source.userId === 'string' && source.userId.trim() ? source.userId.trim() : undefined;
  const principalId = typeof source.principalId === 'string' && source.principalId.trim() ? source.principalId.trim() : undefined;
  const observedAt = typeof source.observedAt === 'string' ? source.observedAt : undefined;
  const evidenceFingerprint = typeof source.evidenceFingerprint === 'string' ? source.evidenceFingerprint : undefined;

  return { status, scopes, role, workspaceId, userId, principalId, observedAt, evidenceFingerprint };
}

export function isActiveGatewaySession(session: GatewaySession): boolean {
  return session.status === 'active';
}

export function isAuthorizationReady(session: GatewaySession): boolean {
  return session.status === 'active' && Boolean(session.role) && session.scopes.length > 0;
}

export function workspaceMatches(session: GatewaySession, workspaceId: string): boolean {
  return session.status === 'active' && session.workspaceId === workspaceId;
}
