/**
 * Canonical operator navigation for the internal KDO engineering command centre.
 *
 * Every non-legacy route belongs to exactly one operator workspace. This is a
 * navigation taxonomy only: it does not grant authority, change route contracts,
 * or alter backend permissions.
 */
export const OPERATOR_WORKSPACES = [
  {
    id: 'overview',
    code: '01',
    title: 'Mission Overview',
    description: 'Operational situation, command intake and mission evidence.',
    pageIds: [
      'dashboard',
      'system-command-center',
      'system-situation',
      'command-intake',
      'operational-command-surface',
      'control-plane-convergence',
      'application-coverage',
    ],
  },
  {
    id: 'engineering',
    code: '02',
    title: 'Engineering Workbench',
    description: 'Repositories, tasks, execution, workflows and verification.',
    pageIds: [
      'software-engineering',
      'github',
      'capabilities',
      'capability-test-lab',
      'resource-catalog',
      'execution',
      'tasks',
      'workflows',
      'workflowruns',
      'scheduler',
      'payload',
      'pdf',
      'platform-certification',
      'certification-operations',
      'promotion-operations',
      'final-platform-certification',
      'backend-integrity-operations',
    ],
  },
  {
    id: 'agents',
    code: '03',
    title: 'Agent & Swarm Operations',
    description: 'Director, workforce, agent intelligence and mission supervision.',
    pageIds: [
      'director',
      'ai-fabric',
      'ai-control-plane',
      'organism-intelligence',
      'brain',
      'council',
      'workforce-operations',
      'intelligence-learning-operations',
      'metaengine',
      'condition',
      'aichat',
      'fleet-intelligence',
      'reflexes',
      'dreams',
      'community',
      'rules',
    ],
  },
  {
    id: 'services',
    code: '04',
    title: 'Services & Infrastructure',
    description: 'Service inventory, topology, connectors and platform channels.',
    pageIds: [
      'connector-fabric',
      'platform-integration',
      'architecture',
      'master-architecture',
      'deployment-topology',
      'circulation',
      'pulse',
      'heartbeat',
      'events',
      'dataflow',
      'integrations',
      'marketplace',
      'servicedetail',
      'email',
      'brands',
      'posts',
      'content',
      'social',
      'messenger',
      'mis',
    ],
  },
  {
    id: 'incidents',
    code: '05',
    title: 'Incidents & Reliability',
    description: 'Failures, alerts, traces, metrics and recovery evidence.',
    pageIds: [
      'reliability-operations',
      'guardian',
      'livelogs',
      'traces',
      'prometheus',
      'predictions',
      'analytics',
      'apianalytics',
      'notifications',
      'competitors',
      'quality',
      'email-triage',
    ],
  },
  {
    id: 'governance',
    code: '06',
    title: 'Governance & Audit',
    description: 'Approvals, security, policies, provenance and audit records.',
    pageIds: [
      'approval-workbench',
      'security-governance',
      'audit',
      'autonomous',
      'platform-boundary',
      'claim-provenance',
      'evidence-lineage',
      'truth-assembly',
      'truth-decision-readiness',
      'decision-context',
      'governance-handoff',
      'governance-outcome',
      'surface-authority',
      'tool-governance',
      'knowledge-evidence-review',
      'knowledge',
      'features',
      'switch',
    ],
  },
  {
    id: 'administration',
    code: '07',
    title: 'Administration',
    description: 'Platform settings, access administration and customer test surfaces.',
    pageIds: [
      'settings',
      'apimanager',
      'business-activation',
      'business-operating-control',
      'sector-platform',
      'customer-settings',
      'customer-organization',
      'customer-billing',
      'customer-support',
      'customer-team',
      'customer-privacy',
      'customer-activity',
      'customer-workflow-preview',
    ],
  },
] as const;

export type OperatorWorkspaceId = (typeof OPERATOR_WORKSPACES)[number]['id'];

export interface OperatorWorkspacePage {
  id: string;
  label: string;
  tier: string;
}

export function getOperatorWorkspaceId(pageId: string): OperatorWorkspaceId | null {
  return OPERATOR_WORKSPACES.find((workspace) => (workspace.pageIds as readonly string[]).includes(pageId))?.id ?? null;
}

/**
 * Project available pages into the seven operator workspaces.
 * Experimental pages remain hidden here; the existing feature-flagged test
 * navigation continues to control whether those pages are shown.
 */
export function getOperatorWorkspaceSections<T extends OperatorWorkspacePage>(
  pages: readonly T[],
  searchQuery = '',
) {
  const query = String(searchQuery || '').trim().toLocaleLowerCase();

  return OPERATOR_WORKSPACES.map((workspace) => {
    const items = pages.filter((page) => {
      if (!(workspace.pageIds as readonly string[]).includes(page.id) || page.tier === 'experimental') return false;
      if (!query) return true;
      return `${page.label} ${page.id} ${workspace.title} ${workspace.description}`
        .toLocaleLowerCase()
        .includes(query);
    });
    return { ...workspace, items };
  }).filter((workspace) => workspace.items.length > 0);
}
