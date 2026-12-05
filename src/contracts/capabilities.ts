/**
 * Command Center capability registry.
 *
 * This is deliberately UI-facing metadata: it defines which operator actions
 * are authoritative backend capabilities. A page must not invent a mutation
 * outside this registry or claim success without an authoritative response.
 */
export type CapabilityKind = 'query' | 'mutation' | 'local';
export type AuthorityLevel = 'none' | 'kcpg_command' | 'direct_kcpg_route';

export interface CapabilityDef {
  id: string;
  label: string;
  kind: CapabilityKind;
  authority: AuthorityLevel;
  apiMethod?: string;
  route?: string;
  workspaceRequired: boolean;
  authoritative: boolean;
  description: string;
}

export const CAPABILITY_REGISTRY: CapabilityDef[] = [
  { id: 'autonomy.set_mode', label: 'Set autonomy mode', kind: 'mutation', authority: 'direct_kcpg_route', apiMethod: 'setAutonomyMode', route: '/owner/autonomy', workspaceRequired: true, authoritative: true, description: 'Changes the authoritative autonomy mode.' },
  { id: 'guardian.lockdown', label: 'Guardian lockdown', kind: 'mutation', authority: 'direct_kcpg_route', apiMethod: 'setLockdownMode', route: '/owner/lockdown', workspaceRequired: true, authoritative: true, description: 'Changes the authoritative lockdown posture.' },
  { id: 'autonomy.step', label: 'Step autonomous loop', kind: 'mutation', authority: 'direct_kcpg_route', apiMethod: 'stepAutonomousLoop', route: '/autonomy/loop/step', workspaceRequired: true, authoritative: true, description: 'Requests one controlled autonomous-loop step.' },
  { id: 'circuit_breaker.reset', label: 'Reset circuit breaker', kind: 'mutation', authority: 'direct_kcpg_route', apiMethod: 'resetCircuitBreaker', route: '/autonomy/circuit-breakers/:id/reset', workspaceRequired: true, authoritative: true, description: 'Requests an authoritative circuit-breaker reset.' },
  { id: 'circulation.check', label: 'Check circulation', kind: 'mutation', authority: 'direct_kcpg_route', apiMethod: 'checkCirculation', route: '/circulation/check', workspaceRequired: true, authoritative: true, description: 'Runs the backend circulation check.' },
  { id: 'circulation.heal', label: 'Heal circulation blockage', kind: 'mutation', authority: 'direct_kcpg_route', apiMethod: 'healBlockage', route: '/circulation/heal/:id', workspaceRequired: true, authoritative: true, description: 'Requests backend blockage remediation.' },
  { id: 'content.generate_candidate', label: 'Generate content candidate', kind: 'mutation', authority: 'direct_kcpg_route', apiMethod: 'generateTopicCandidate', route: '/content/candidates', workspaceRequired: true, authoritative: true, description: 'Creates a backend content candidate.' },
  { id: 'content.publish_candidate', label: 'Publish content candidate', kind: 'mutation', authority: 'direct_kcpg_route', apiMethod: 'publishContentTopic', route: '/content/candidates/:id/publish', workspaceRequired: true, authoritative: true, description: 'Requests publication through the backend workflow.' },
  { id: 'workspace.create', label: 'Create workspace', kind: 'mutation', authority: 'direct_kcpg_route', apiMethod: 'createWorkspace', route: '/workspaces', workspaceRequired: false, authoritative: true, description: 'Creates a workspace through KCPG.' },
  { id: 'workspace.switch', label: 'Switch workspace', kind: 'mutation', authority: 'direct_kcpg_route', apiMethod: 'switchWorkspace', route: '/workspaces/:id/switch', workspaceRequired: false, authoritative: true, description: 'Changes the active workspace context.' },
  { id: 'brand.create', label: 'Create brand', kind: 'mutation', authority: 'direct_kcpg_route', apiMethod: 'createBrand', route: '/workspaces/:workspaceId/brands', workspaceRequired: true, authoritative: true, description: 'Creates a workspace-scoped brand.' },
  { id: 'social.create_account', label: 'Create social account', kind: 'mutation', authority: 'direct_kcpg_route', apiMethod: 'createSocialAccount', route: '/workspaces/:workspaceId/social-accounts', workspaceRequired: true, authoritative: true, description: 'Creates a workspace-scoped social account.' },
  { id: 'social.health_check', label: 'Check social account health', kind: 'mutation', authority: 'direct_kcpg_route', apiMethod: 'healthCheckSocialAccount', route: '/social-accounts/:id/health-check', workspaceRequired: true, authoritative: true, description: 'Runs an authoritative provider health check.' },
  { id: 'ai_profile.create', label: 'Create AI profile', kind: 'mutation', authority: 'direct_kcpg_route', apiMethod: 'createAIProfile', route: '/workspaces/:workspaceId/ai-profiles', workspaceRequired: true, authoritative: true, description: 'Creates a workspace-scoped AI profile.' },
  { id: 'knowledge.index', label: 'Index knowledge', kind: 'mutation', authority: 'direct_kcpg_route', apiMethod: 'indexKnowledge', route: '/knowledge', workspaceRequired: true, authoritative: true, description: 'Persists knowledge through the backend.' },
  { id: 'keys.create', label: 'Create API key', kind: 'mutation', authority: 'direct_kcpg_route', apiMethod: 'createKey', route: '/keys', workspaceRequired: true, authoritative: true, description: 'Creates an API key through the backend.' },
  { id: 'keys.revoke', label: 'Revoke API key', kind: 'mutation', authority: 'direct_kcpg_route', apiMethod: 'revokeKey', route: '/keys/:id', workspaceRequired: true, authoritative: true, description: 'Revokes an API key through the backend.' },
  { id: 'posts.create', label: 'Create post', kind: 'mutation', authority: 'direct_kcpg_route', apiMethod: 'createPost', route: '/posts', workspaceRequired: true, authoritative: true, description: 'Creates a backend post record.' },
  { id: 'posts.delete', label: 'Delete post', kind: 'mutation', authority: 'direct_kcpg_route', apiMethod: 'deletePost', route: '/posts/:id', workspaceRequired: true, authoritative: true, description: 'Deletes a backend post record.' },
  { id: 'director.supervision.reconcile', label: 'Reconcile persistent Director cycle', kind: 'mutation', authority: 'direct_kcpg_route', apiMethod: 'reconcileDirectorSupervisionCycle', route: '/director/supervision/cycles/:cycleId/reconcile', workspaceRequired: true, authoritative: true, description: 'Records a signed platform Super Admin decision to close one outcome-unknown supervisory cycle as failed without replaying providers or granting execution authority.' },
  { id: 'local.ui', label: 'Local UI operation', kind: 'local', authority: 'none', workspaceRequired: false, authoritative: false, description: 'Purely local presentation/tooling action; must not claim backend state changed.' },
];

export const CAPABILITY_BY_ID = Object.fromEntries(CAPABILITY_REGISTRY.map((c) => [c.id, c]));

export function getCapability(id: string): CapabilityDef | undefined {
  return CAPABILITY_BY_ID[id];
}

export function assertAuthoritativeCapability(id: string): CapabilityDef {
  const capability = getCapability(id);
  if (!capability || !capability.authoritative || capability.kind !== 'mutation') {
    throw new Error(`Non-authoritative command-center capability: ${id}`);
  }
  return capability;
}
