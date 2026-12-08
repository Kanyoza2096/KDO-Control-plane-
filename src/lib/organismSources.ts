export interface OrganismSourceDescriptor {
  id: string;
  label: string;
  route: string;
  openLabel?: string;
  path: string;
  pathTemplate?: boolean;
  purpose: string;
  dependencies: string[];
  apiMethod: string;
}

/**
 * Static contract metadata for the Organism Intelligence surface. Loaders live
 * in the page so this module stays free of transport/runtime imports and can be
 * verified without booting the browser store.
 */
export const ORGANISM_SOURCES: OrganismSourceDescriptor[] = [
  { id: 'director', label: 'Director', route: 'director', path: '/director/status', apiMethod: 'getDirectorStatus', purpose: 'Strategic direction, mission orchestration and governed task approvals.', dependencies: ['AI Brain', 'Guardian', 'Council'] },
  { id: 'brain', label: 'AI Brain', route: 'brain', path: '/ai-control-plane/snapshot', apiMethod: 'getAIControlPlaneSnapshot', purpose: 'Workforce cognition, model inventory and agent runtime projection.', dependencies: ['Director', 'AI Fabric'] },
  { id: 'ooda', label: 'OODA', route: 'director', openLabel: 'Director', path: '/director/ooda/state', apiMethod: 'getDirectorOodaState', purpose: 'Observe-orient-decide-act state, priorities and action preferences.', dependencies: ['Director', 'Meta Engine', 'Condition Engine'] },
  { id: 'content', label: 'Content Engine', route: 'content', path: '/content/queue', apiMethod: 'getContentQueue', purpose: 'Content candidate queue, publishing readiness and delivery evidence.', dependencies: ['Guardian', 'Scheduler', 'Content Quality'] },
  { id: 'meta', label: 'Meta Engine', route: 'metaengine', path: '/meta/status', apiMethod: 'getMetaStatus', purpose: 'Self-diagnosis, dependency graph, incidents and recovery planning.', dependencies: ['Condition Engine', 'Guardian'] },
  { id: 'condition', label: 'Condition Engine', route: 'condition', path: '/condition/health', apiMethod: 'getConditionHealth', purpose: 'Condition baselines, experiments and decisions.', dependencies: ['Meta Engine', 'Analytics'] },
  { id: 'guardian', label: 'Guardian', route: 'guardian', path: '/guardian/status', apiMethod: 'getGuardianStatus', purpose: 'Security posture, issues and blocklist governance.', dependencies: ['Council', 'Audit'] },
  { id: 'council', label: 'Council', route: 'council', path: '/council/statistics', apiMethod: 'getCouncilStats', purpose: 'Governance membership, statistics and decision history.', dependencies: ['Guardian', 'Approvals'] },
  { id: 'swarm', label: 'Swarm Runtime', route: 'director', openLabel: 'Director', path: '/runtime/workforce-execution', apiMethod: 'getWorkforceExecutionStatus', purpose: 'Swarm execution, worker waves and mission concurrency.', dependencies: ['Director', 'AI Brain', 'Execution'] },
  { id: 'agents', label: 'Specialist Agents', route: 'ai-fabric', path: '/workspaces/:id/ai-profiles', pathTemplate: true, apiMethod: 'getAIProfiles', purpose: 'Workspace AI profiles and specialist agent configuration.', dependencies: ['AI Brain', 'Workspace'] },
  { id: 'tools', label: 'Connected Tools', route: 'connector-fabric', path: '/connectors/fabric', apiMethod: 'getConnectorFabricReadModel', purpose: 'Connected tools, provider inventory and evidence coverage.', dependencies: ['Guardian', 'Execution'] },
];
