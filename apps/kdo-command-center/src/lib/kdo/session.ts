/**
 * Authoritative KCPG session projection.
 *
 * The browser may project this contract but may not manufacture identity,
 * role, scopes, or workspace authority. A session is authenticated only when
 * KCPG explicitly reports status=active. Role and scopes are separate
 * predicates; workspace authority is never inferred from a caller-supplied
 * value.
 */

export type GatewaySessionStatus = 'active' | 'expired' | 'revoked' | 'disconnected' | 'unknown';
export type GatewayRole = 'viewer' | 'operator' | 'owner' | 'admin';

export interface GatewaySession {
  status: GatewaySessionStatus;
  scopes: string[];
  role?: GatewayRole;
  workspaceId?: string;
  userId?: string;
  observedAt?: string;
  evidenceFingerprint?: string;
}

const ROLES = new Set<GatewayRole>(['viewer', 'operator', 'owner', 'admin']);
const STATUSES = new Set<GatewaySessionStatus>(['active', 'expired', 'revoked', 'disconnected', 'unknown']);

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
  const observedAt = typeof source.observedAt === 'string' ? source.observedAt : undefined;
  const evidenceFingerprint = typeof source.evidenceFingerprint === 'string' ? source.evidenceFingerprint : undefined;

  return { status, scopes, role, workspaceId, userId, observedAt, evidenceFingerprint };
}

export function isActiveGatewaySession(session: GatewaySession | null | undefined): boolean {
  return session?.status === 'active';
}

export function isAuthorizationReady(session: GatewaySession | null | undefined): boolean {
  return Boolean(session && session.status === 'active' && session.role && session.scopes.length > 0);
}

export function workspaceMatches(session: GatewaySession | null | undefined, workspaceId: string): boolean {
  return Boolean(session && session.status === 'active' && session.workspaceId === workspaceId);
}
