/**
 * KDO governed tool / MCP-style access contract.
 * Projection and policy metadata only. Tool registration never grants execution authority.
 */
export const TOOL_GOVERNANCE_CONTRACT = 'kdo.tool-governance/v1' as const;

export type ToolTransport = 'mcp' | 'http' | 'internal' | 'connector';
export type ToolTrust = 'UNTRUSTED' | 'REVIEW' | 'TRUSTED' | 'REVOKED' | 'UNKNOWN';
export type ToolLifecycle = 'NOT_BOUND' | 'BOUND' | 'CERTIFIED' | 'ACTIVE' | 'REVOKED' | 'UNKNOWN';
export type ToolTruth = 'OBSERVED' | 'DEGRADED' | 'UNKNOWN' | 'CONFLICTED' | 'STALE';

export interface ToolScope {
  workspaceId?: string;
  capabilities: readonly string[];
  resources: readonly string[];
}

export interface GovernedToolRecord {
  id: string;
  name: string;
  description: string;
  transport: ToolTransport;
  trust: ToolTrust;
  lifecycle: ToolLifecycle;
  truth: ToolTruth;
  scope: ToolScope;
  schemaFingerprint?: string;
  policyIds: readonly string[];
  observedAt?: string;
  provenance?: string;
}

export type ToolInvocationDisposition =
  | 'PROPOSED'
  | 'POLICY_ALLOWED'
  | 'AUTHORIZATION_REQUIRED'
  | 'AUTHORIZED'
  | 'DENIED'
  | 'REVOKED'
  | 'UNPROVEN';

export interface ToolInvocationEvidence {
  invocationId: string;
  toolId: string;
  runId?: string;
  transactionId?: string;
  disposition: ToolInvocationDisposition;
  requestedAt: string;
  evidenceRef?: string;
  receiptRef?: string;
  verificationRef?: string;
}

export const TOOL_GOVERNANCE_INVARIANTS = [
  'Tool registration does not grant execution authority.',
  'MCP transport is an interoperability mechanism, not an authorization boundary.',
  'Tool scope is constrained by workspace, capability and resource policy.',
  'AI policy evaluation does not replace authoritative authorization.',
  'Consequential tool invocations use the canonical KCPG → Action Kernel path.',
  'A tool receipt is evidence, not proof of final state.',
  'Verification and reconciliation remain separate from invocation success.',
  'Revocation fails closed and prevents new consequential invocations.',
  'Missing authoritative tool records remain UNKNOWN rather than fabricated.',
  'Tool invocation evidence is linked to the canonical Run/Transaction model when available.',
] as const;

export interface ToolGovernanceSnapshot {
  contract: typeof TOOL_GOVERNANCE_CONTRACT;
  authority: 'projection-only';
  executionAuthority: 'action-kernel';
  truth: ToolTruth;
  tools: readonly GovernedToolRecord[];
  invariants: typeof TOOL_GOVERNANCE_INVARIANTS;
}

export function emptyToolGovernanceSnapshot(): ToolGovernanceSnapshot {
  return {
    contract: TOOL_GOVERNANCE_CONTRACT,
    authority: 'projection-only',
    executionAuthority: 'action-kernel',
    truth: 'UNKNOWN',
    tools: [],
    invariants: TOOL_GOVERNANCE_INVARIANTS,
  };
}
