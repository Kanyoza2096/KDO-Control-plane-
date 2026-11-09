export type GovernanceState = 'OBSERVED' | 'HEALTHY' | 'DEGRADED' | 'UNAVAILABLE' | 'NOT_PROVEN';

export interface GovernanceOperationsSnapshot {
  schema: 'KDO.GovernanceOperationsSnapshot/v1';
  state: GovernanceState;
  constitution: Record<string, unknown> | null;
  policies: Array<Record<string, unknown>>;
  risks: Array<Record<string, unknown>>;
  decisions: Array<Record<string, unknown>>;
  council: Record<string, unknown> | null;
  approvals: Array<Record<string, unknown>>;
  policiesObserved: boolean;
  risksObserved: boolean;
  decisionsObserved: boolean;
  approvalsObserved: boolean;
  authority: Record<string, unknown> | null;
  evidence: string[];
  unavailableAreas: string[];
  observedAt: string;
  sourceAuthority: 'backend_observation';
  sideEffects: false;
}

export function buildGovernanceOperationsSnapshot(sources: {
  readModel?: any;
  council?: any;
  authority?: any;
}): GovernanceOperationsSnapshot {
  const read = sources.readModel;
  const governance = read?.sections?.governance?.data ?? read?.sources?.governance ?? read?.governance ?? {};
  const policiesRaw = governance?.policies ?? governance?.policy_registry ?? [];
  const risksRaw = governance?.risks ?? governance?.risk_register ?? [];
  const decisionsRaw = governance?.decisions ?? [];
  const approvalsRaw = governance?.approvals ?? governance?.human_approvals ?? [];
  const policies = Array.isArray(policiesRaw) ? policiesRaw.filter(Boolean) : [];
  const risks = Array.isArray(risksRaw) ? risksRaw.filter(Boolean) : [];
  const decisions = Array.isArray(decisionsRaw) ? decisionsRaw.filter(Boolean) : [];
  const approvals = Array.isArray(approvalsRaw) ? approvalsRaw.filter(Boolean) : [];
  const policiesObserved = Array.isArray(governance?.policies) || Array.isArray(governance?.policy_registry);
  const risksObserved = Array.isArray(governance?.risks) || Array.isArray(governance?.risk_register);
  const decisionsObserved = Array.isArray(governance?.decisions) || Array.isArray(sources.council?.decisions);
  const approvalsObserved = Array.isArray(governance?.approvals) || Array.isArray(governance?.human_approvals);

  const evidence: string[] = [];
  if (read) evidence.push('command-center/read-model');
  if (sources.council) evidence.push('council/decisions');
  if (sources.authority) evidence.push('runtime/autonomous-workforce-bridge');

  const unavailableAreas: string[] = [];
  if (!governance?.constitution) unavailableAreas.push('constitution');
  if (!policiesObserved) unavailableAreas.push('policy registry');
  if (!risksObserved) unavailableAreas.push('risk register');
  if (!decisionsObserved) unavailableAreas.push('decision history');
  if (!approvalsObserved) unavailableAreas.push('human approval queue');
  if (!sources.authority) unavailableAreas.push('authority boundary');

  const state: GovernanceState = !read && !sources.council && !sources.authority
    ? 'UNAVAILABLE'
    : governance?.healthy === false
      ? 'DEGRADED'
      : read || sources.council || sources.authority
        ? 'OBSERVED'
        : 'NOT_PROVEN';

  return {
    schema: 'KDO.GovernanceOperationsSnapshot/v1',
    state,
    constitution: governance?.constitution ?? null,
    policies,
    risks,
    decisions: decisions.length ? decisions : (Array.isArray(sources.council?.decisions) ? sources.council.decisions : []),
    council: sources.council ?? governance?.council ?? null,
    approvals,
    policiesObserved,
    risksObserved,
    decisionsObserved,
    approvalsObserved,
    authority: sources.authority ?? governance?.authority ?? null,
    evidence,
    unavailableAreas,
    observedAt: new Date().toISOString(),
    sourceAuthority: 'backend_observation',
    sideEffects: false,
  };
}

export const GOVERNANCE_OPERATIONS_CONTRACT = {
  schema: 'KDO.GovernanceOperationsContract/v1',
  readEndpoints: [
    'GET /command-center/read-model',
    'GET /council/decisions?limit=50',
    'GET /runtime/autonomous-workforce-bridge',
  ],
  mutationBoundary: 'No governance mutation is admitted by the Control Plane until an authoritative command contract exists for policy evaluation, Council decision, human approval, authority grant, override, and audit evidence.',
  decisionBoundary: 'Council recommendation is not execution authority; approval is not execution; authority must be explicitly granted by the governed action path.',
  evidenceBoundary: 'OBSERVED ≠ INFERRED ≠ RECOMMENDED ≠ APPROVED ≠ AUTHORIZED ≠ EXECUTED.',
} as const;
