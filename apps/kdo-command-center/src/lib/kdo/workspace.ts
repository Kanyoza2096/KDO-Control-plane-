/**
 * Defensive workspace guard.
 *
 * KCPG/backend/RLS remain the authoritative enforcement boundary. This check
 * only prevents the UI from substituting a caller-supplied workspace for the
 * gateway-bound session workspace.
 */
export interface WorkspaceContext {
  authenticated: boolean;
  workspaceId?: string;
}

export type WorkspaceAccessDecision =
  | { allowed: true; workspaceId: string }
  | { allowed: false; reason: 'UNAUTHENTICATED' | 'NO_WORKSPACE' | 'WORKSPACE_MISMATCH' };

export function authorizeWorkspaceContext(
  context: WorkspaceContext,
  requestedWorkspaceId?: string,
): WorkspaceAccessDecision {
  if (!context.authenticated) return { allowed: false, reason: 'UNAUTHENTICATED' };
  if (!context.workspaceId) return { allowed: false, reason: 'NO_WORKSPACE' };
  if (requestedWorkspaceId !== undefined && requestedWorkspaceId !== context.workspaceId) {
    return { allowed: false, reason: 'WORKSPACE_MISMATCH' };
  }
  return { allowed: true, workspaceId: context.workspaceId };
}

export function requireWorkspaceContext(
  context: WorkspaceContext,
  requestedWorkspaceId?: string,
): string {
  const decision = authorizeWorkspaceContext(context, requestedWorkspaceId);
  if (decision.allowed === false) {
    throw new Error(`Workspace access blocked: ${decision.reason}`);
  }
  return decision.workspaceId;
}
