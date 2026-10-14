/**
 * KDO resource-oriented navigation vocabulary.
 * This is metadata only: it does not fetch data and does not authorize or execute commands.
 */
export type ControlPlaneResourceKind =
  | 'provider'
  | 'connector'
  | 'capability'
  | 'action'
  | 'execution'
  | 'incident'
  | 'worker'
  | 'sector'
  | 'workspace'
  | 'evidence'
  | 'recovery-plan'
  | 'reliability'
  | 'agent'
  | 'team'
  | 'model'
  | 'tool'
  | 'policy'
  | 'budget'
  | 'run'
  | 'decision';

export interface ControlPlaneResourceDefinition {
  kind: ControlPlaneResourceKind;
  label: string;
  description: string;
  views: readonly string[];
  commandAuthority: 'kcpg-governed';
}

export const CONTROL_PLANE_RESOURCES: readonly ControlPlaneResourceDefinition[] = [
  { kind: 'provider', label: 'Providers', description: 'External systems that KDO can bind through Connector Fabric.', views: ['overview', 'health', 'capabilities', 'actions', 'evidence', 'certification'], commandAuthority: 'kcpg-governed' },
  { kind: 'connector', label: 'Connectors', description: 'Provider adapters and their semantic bindings.', views: ['overview', 'health', 'capabilities', 'credentials', 'evidence', 'certification'], commandAuthority: 'kcpg-governed' },
  { kind: 'capability', label: 'Capabilities', description: 'Canonical capabilities exposed to governed actions and workers.', views: ['overview', 'actions', 'providers', 'policy', 'evidence', 'certification'], commandAuthority: 'kcpg-governed' },
  { kind: 'action', label: 'Actions', description: 'Canonical ActionIntent contracts and their execution requirements.', views: ['overview', 'governance', 'authorization', 'providers', 'history', 'evidence'], commandAuthority: 'kcpg-governed' },
  { kind: 'execution', label: 'Executions', description: 'Durable execution lifecycle from intent through verification and reconciliation.', views: ['overview', 'timeline', 'receipt', 'verification', 'reconciliation', 'evidence'], commandAuthority: 'kcpg-governed' },
  { kind: 'incident', label: 'Incidents', description: 'Operational incidents, causal evidence and recovery posture.', views: ['overview', 'timeline', 'causes', 'dependencies', 'recovery', 'evidence'], commandAuthority: 'kcpg-governed' },
  { kind: 'worker', label: 'Workers', description: 'Controlled AI/autonomous workers with identity, capabilities and policy.', views: ['overview', 'runs', 'tools', 'policy', 'traces', 'evidence'], commandAuthority: 'kcpg-governed' },
  { kind: 'sector', label: 'Sectors', description: 'Domain packs composed of actions, providers, policies and workers.', views: ['overview', 'actions', 'providers', 'workflows', 'health', 'certification'], commandAuthority: 'kcpg-governed' },
  { kind: 'workspace', label: 'Workspaces', description: 'Isolation boundary for operator context, resources and evidence.', views: ['overview', 'members', 'roles', 'resources', 'activity', 'security'], commandAuthority: 'kcpg-governed' },
  { kind: 'evidence', label: 'Evidence', description: 'Receipts, observations, verification records and audit evidence.', views: ['overview', 'timeline', 'chain', 'source', 'integrity'], commandAuthority: 'kcpg-governed' },
  { kind: 'recovery-plan', label: 'Recovery Plans', description: 'Continuity and recovery objectives, artifacts and ordered steps.', views: ['overview', 'readiness', 'artifacts', 'steps', 'verification'], commandAuthority: 'kcpg-governed' },
  { kind: 'reliability', label: 'Reliability & Operations', description: 'Operational posture synthesized from health, incidents, reconciliation, recovery and evidence.', views: ['overview', 'health', 'incidents', 'reconciliation', 'recovery', 'evidence', 'certification'], commandAuthority: 'kcpg-governed' },
  { kind: 'agent', label: 'Agents', description: 'Governed AI identities that may propose analysis or actions under explicit policy.', views: ['overview', 'runs', 'tools', 'policy', 'decisions', 'evidence'], commandAuthority: 'kcpg-governed' },
  { kind: 'team', label: 'AI Teams', description: 'Coordinated agent groups with bounded roles, delegation and workspace scope.', views: ['overview', 'members', 'delegation', 'runs', 'policy', 'evidence'], commandAuthority: 'kcpg-governed' },
  { kind: 'model', label: 'Models', description: 'AI model resources, versions, providers, capabilities, budgets and certification posture.', views: ['overview', 'versions', 'providers', 'policy', 'budget', 'certification'], commandAuthority: 'kcpg-governed' },
  { kind: 'tool', label: 'Tools', description: 'Governed tools and MCP-style capabilities exposed to agents without granting authority by declaration.', views: ['overview', 'schemas', 'scopes', 'policy', 'usage', 'evidence'], commandAuthority: 'kcpg-governed' },
  { kind: 'policy', label: 'AI Policies', description: 'Deterministic constraints governing models, agents, tools, delegation and autonomy.', views: ['overview', 'rules', 'scope', 'decisions', 'evidence'], commandAuthority: 'kcpg-governed' },
  { kind: 'budget', label: 'AI Budgets', description: 'Workspace and agent budget boundaries for model and tool consumption.', views: ['overview', 'limits', 'usage', 'alerts', 'evidence'], commandAuthority: 'kcpg-governed' },
  { kind: 'run', label: 'AI Runs', description: 'AI reasoning and worker runs linked to the canonical KDO Run Model.', views: ['overview', 'steps', 'traces', 'decisions', 'evidence'], commandAuthority: 'kcpg-governed' },
  { kind: 'decision', label: 'AI Decisions', description: 'AI proposals and decisions with provenance, policy evaluation and human/governance disposition.', views: ['overview', 'provenance', 'policy', 'disposition', 'evidence'], commandAuthority: 'kcpg-governed' },
] as const;

export function getControlPlaneResource(kind: ControlPlaneResourceKind) {
  return CONTROL_PLANE_RESOURCES.find((resource) => resource.kind === kind);
}
