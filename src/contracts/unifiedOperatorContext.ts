/** P73 shared operator context projection. It is informational and cannot grant authority. */
export const UNIFIED_OPERATOR_CONTEXT_SCHEMA = 'kdo.unified-operator-context/v1' as const;
export interface UnifiedOperatorContext {
  schema: typeof UNIFIED_OPERATOR_CONTEXT_SCHEMA;
  workspaceId?: string;
  principalId?: string;
  sessionId?: string;
  role?: string;
  capabilities: string[];
  surface: string;
  truth: 'LIVE'|'DEGRADED'|'UNKNOWN'|'STALE'|'CONFLICTED'|'UNPROVEN';
  observedAt?: string;
  evidenceRefs: string[];
  decisionContextId?: string;
  governanceOutcomeId?: string;
  authoritative: false;
  executionAuthority: 'NONE';
}
