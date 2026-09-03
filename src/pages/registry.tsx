import { lazy, type ComponentType } from 'react';
import { showExperimentalPages } from '../lib/featureFlags';

/**
 * Page taxonomy aligned to Elite+ Control Plane architecture:
 *
 * LEVEL 1 — COMMAND        Mission Control (Dashboard)
 * LEVEL 2 — INTELLIGENCE   Brain, Council, AI, Director, Meta, Condition
 * LEVEL 3 — ORGANISM       Topology, DFMO/Circulation, Events, Plugins, Workflows
 * LEVEL 4 — OPERATIONS     Incidents, Traces/Logs, Experiments
 * LEVEL 5 — GOVERNANCE     Autonomy, Security, Audit, Settings
 */

export type PageTier = 'critical' | 'secondary' | 'experimental';
export type PageLevel = 'command' | 'intelligence' | 'organism' | 'operations' | 'governance';

export interface PageDef {
  id: string;
  label: string;
  tier: PageTier;
  level: PageLevel;
  /** Lazy page component */
  component: ComponentType<any>;
}

function L(loader: () => Promise<{ [k: string]: ComponentType<any> }>, exportName: string) {
  return lazy(() =>
    loader().then((m) => ({
      default: m[exportName] || (m as any).default,
    }))
  );
}

/**
 * Central page registry — replaces the giant App.tsx switch.
 * Tier guides sidebar curation; level groups by architectural plane.
 */
export const PAGE_REGISTRY: PageDef[] = [
  // ─── LEVEL 1 — COMMAND ───
  { id: 'dashboard', label: 'Mission Control', tier: 'critical', level: 'command', component: L(() => import('./Dashboard'), 'DashboardPage') },

  // ─── LEVEL 2 — INTELLIGENCE ───
  { id: 'brain', label: 'Brain Center', tier: 'critical', level: 'intelligence', component: L(() => import('./AIBrain'), 'AIBrainPage') },
  { id: 'council', label: 'Council', tier: 'critical', level: 'intelligence', component: L(() => import('./Council'), 'CouncilDecisionCenterPage') },
  { id: 'director', label: 'Director', tier: 'critical', level: 'intelligence', component: L(() => import('./Director'), 'DirectorPage') },
  { id: 'metaengine', label: 'Meta Engine', tier: 'critical', level: 'intelligence', component: L(() => import('./MetaEngine'), 'MetaEnginePage') },
  { id: 'condition', label: 'Condition Engine', tier: 'secondary', level: 'intelligence', component: L(() => import('./ConditionEngine'), 'ConditionEnginePage') },
  { id: 'aiengine', label: 'AI Center', tier: 'secondary', level: 'intelligence', component: L(() => import('./AIEngine'), 'AIEnginePage') },
  { id: 'aichat', label: 'AI Chat', tier: 'secondary', level: 'intelligence', component: L(() => import('./AIChat'), 'AIChatPage') },
  { id: 'aiprofiles', label: 'AI Profiles', tier: 'secondary', level: 'intelligence', component: L(() => import('./AIProfiles'), 'AIProfilesPage') },

  // ─── LEVEL 3 — ORGANISM ───
  { id: 'architecture', label: 'Organism Map', tier: 'critical', level: 'organism', component: L(() => import('./SystemArchitecture'), 'SystemArchitecturePage') },
  { id: 'circulation', label: 'DFMO / Circulation', tier: 'critical', level: 'organism', component: L(() => import('./Circulation'), 'CirculationPage') },
  { id: 'pulse', label: 'Pulse', tier: 'secondary', level: 'organism', component: L(() => import('./Pulse'), 'PulsePage') },
  { id: 'heartbeat', label: 'Heartbeat', tier: 'secondary', level: 'organism', component: L(() => import('./Heartbeat'), 'HeartbeatPage') },
  { id: 'events', label: 'Events', tier: 'secondary', level: 'organism', component: L(() => import('./EventDashboard'), 'EventDashboardPage') },
  { id: 'workflows', label: 'Workflows', tier: 'critical', level: 'organism', component: L(() => import('./Workflows'), 'WorkflowsPage') },
  { id: 'workflowruns', label: 'Workflow Runs', tier: 'experimental', level: 'organism', component: L(() => import('./WorkflowRuns'), 'WorkflowRunsPage') },
  { id: 'posts', label: 'Posts', tier: 'critical', level: 'organism', component: L(() => import('./Posts'), 'PostsPage') },
  { id: 'dataflow', label: 'Data Flow', tier: 'experimental', level: 'organism', component: L(() => import('./DataFlowVisualizer'), 'DataFlowVisualizerPage') },
  { id: 'reflexes', label: 'Reflexes', tier: 'secondary', level: 'organism', component: L(() => import('./Reflexes'), 'ReflexesPage') },
  { id: 'dreams', label: 'Dreams', tier: 'experimental', level: 'organism', component: L(() => import('./Dreams'), 'DreamsPage') },

  // ─── LEVEL 4 — OPERATIONS ───
  { id: 'incident', label: 'Incidents', tier: 'critical', level: 'operations', component: L(() => import('./IncidentCenter'), 'IncidentCenterPage') },
  { id: 'guardian', label: 'Guardian', tier: 'critical', level: 'operations', component: L(() => import('./Guardian'), 'GuardianPage') },
  { id: 'livelogs', label: 'Live Logs / Traces', tier: 'critical', level: 'operations', component: L(() => import('./LiveLogs'), 'LiveLogsPage') },
  { id: 'traces', label: 'Traces', tier: 'critical', level: 'operations', component: L(() => import('./Traces'), 'TracesPage') },
  { id: 'monitoring', label: 'Monitoring', tier: 'experimental', level: 'operations', component: L(() => import('./Monitoring'), 'MonitoringPage') },
  { id: 'prometheus', label: 'Prometheus', tier: 'experimental', level: 'operations', component: L(() => import('./PrometheusMetrics'), 'PrometheusMetricsPage') },
  { id: 'predictions', label: 'Predictions / Experiments', tier: 'secondary', level: 'operations', component: L(() => import('./Predictions'), 'PredictionsPage') },
  { id: 'analytics', label: 'Analytics', tier: 'experimental', level: 'operations', component: L(() => import('./Analytics'), 'AnalyticsPage') },
  { id: 'apianalytics', label: 'API Analytics', tier: 'experimental', level: 'operations', component: L(() => import('./ApiAnalytics'), 'ApiAnalyticsPage') },
  { id: 'tasks', label: 'Tasks', tier: 'secondary', level: 'operations', component: L(() => import('./Tasks'), 'TasksPage') },
  { id: 'scheduler', label: 'Scheduler', tier: 'secondary', level: 'operations', component: L(() => import('./Scheduler'), 'SchedulerPage') },

  // ─── LEVEL 5 — GOVERNANCE ───
  { id: 'autonomous', label: 'Autonomy', tier: 'critical', level: 'governance', component: L(() => import('./AutonomousLoop'), 'AutonomousLoopPage') },
  { id: 'security', label: 'Security', tier: 'critical', level: 'governance', component: L(() => import('./Security'), 'SecurityPage') },
  { id: 'audit', label: 'Audit', tier: 'critical', level: 'governance', component: L(() => import('./AuditLogs'), 'AuditLogsPage') },
  { id: 'settings', label: 'Settings', tier: 'critical', level: 'governance', component: L(() => import('./Settings'), 'SettingsPage') },
  { id: 'users', label: 'Users', tier: 'secondary', level: 'governance', component: L(() => import('./Users'), 'UsersPage') },
  { id: 'tenants', label: 'Tenants', tier: 'secondary', level: 'governance', component: L(() => import('./Tenants'), 'TenantsPage') },
  { id: 'apimanager', label: 'API Keys', tier: 'secondary', level: 'governance', component: L(() => import('./APIManager'), 'APIManagerPage') },

  // ─── Secondary / integrations (organism organs) ───
  { id: 'brands', label: 'Brands', tier: 'secondary', level: 'organism', component: L(() => import('./Brands'), 'BrandsPage') },
  { id: 'integrations', label: 'Plugins / Integrations', tier: 'secondary', level: 'organism', component: L(() => import('./Integrations'), 'IntegrationsPage') },
  { id: 'social', label: 'Social Accounts', tier: 'secondary', level: 'organism', component: L(() => import('./SocialAccounts'), 'SocialAccountsPage') },
  { id: 'notifications', label: 'Notifications', tier: 'secondary', level: 'operations', component: L(() => import('./Notifications'), 'NotificationsPage') },
  { id: 'messenger', label: 'Messenger', tier: 'secondary', level: 'operations', component: L(() => import('./Messenger'), 'MessengerPage') },
  { id: 'knowledge', label: 'Knowledge Base', tier: 'secondary', level: 'intelligence', component: L(() => import('./KnowledgeBase'), 'KnowledgeBasePage') },
  { id: 'features', label: 'Features', tier: 'secondary', level: 'governance', component: L(() => import('./Features'), 'FeaturesPage') },
  { id: 'competitors', label: 'Competitors', tier: 'secondary', level: 'operations', component: L(() => import('./Competitors'), 'CompetitorsPage') },
  { id: 'quality', label: 'Content Quality', tier: 'secondary', level: 'operations', component: L(() => import('./ContentQuality'), 'ContentQualityPage') },
  { id: 'content', label: 'Content Engine', tier: 'secondary', level: 'organism', component: L(() => import('./ContentEngine'), 'ContentEnginePage') },
  { id: 'github', label: 'GitHub', tier: 'secondary', level: 'organism', component: L(() => import('./GitHubConnector'), 'GitHubConnectorPage') },
  { id: 'rules', label: 'Rule Builder', tier: 'secondary', level: 'intelligence', component: L(() => import('./RuleBuilder'), 'RuleBuilderPage') },

  // ─── Experimental shells ───
  { id: 'switch', label: 'Universal Switch', tier: 'experimental', level: 'governance', component: L(() => import('./UniversalSwitch'), 'UniversalSwitchPage') },
  { id: 'email', label: 'Email Service', tier: 'experimental', level: 'organism', component: L(() => import('./EmailService'), 'EmailServicePage') },
  { id: 'pdf', label: 'PDF Merger', tier: 'experimental', level: 'organism', component: L(() => import('./PDFMerger'), 'PDFMergerPage') },
  { id: 'payload', label: 'Payload Inspector', tier: 'experimental', level: 'operations', component: L(() => import('./PayloadInspector'), 'PayloadInspectorPage') },
  { id: 'marketplace', label: 'Marketplace', tier: 'experimental', level: 'organism', component: L(() => import('./Marketplace'), 'MarketplacePage') },
  { id: 'mis', label: 'MIS Manager', tier: 'experimental', level: 'operations', component: L(() => import('./MISManager'), 'MISManagerPage') },
  { id: 'community', label: 'Community Council', tier: 'experimental', level: 'intelligence', component: L(() => import('./CommunityCouncil'), 'CommunityCouncilPage') },
  { id: 'servicedetail', label: 'Service Detail', tier: 'experimental', level: 'organism', component: L(() => import('./ServiceDetail'), 'ServiceDetailPage') },
];

export const PAGE_BY_ID = Object.fromEntries(PAGE_REGISTRY.map((p) => [p.id, p]));

/** Alias map so old App switch ids still resolve */
export const PAGE_ALIASES: Record<string, string> = {
  rulebuilder: 'rules',
  emailservice: 'email',
  pdfmerger: 'pdf',
  payloadinspector: 'payload',
  prometheusmetrics: 'prometheus',
  apimanager: 'apimanager',
  socialaccounts: 'social',
  workflowruns: 'workflowruns',
  communitycouncil: 'community',
  eventdashboard: 'events',
  dataflowvisualizer: 'dataflow',
  systemarchitecture: 'architecture',
  githubconnector: 'github',
  contentquality: 'quality',
  conditionengine: 'condition',
  contentengine: 'content',
  autonomousloop: 'autonomous',
  // Elite+ aliases from review
  missioncontrol: 'dashboard',
  mission: 'dashboard',
  braincenter: 'brain',
  aicenter: 'aiengine',
  organismmap: 'architecture',
  organism: 'architecture',
  dfmo: 'circulation',
  traces: 'traces',
  logs: 'livelogs',
  experiments: 'predictions',
  auditlogs: 'audit',
};

export function resolvePageId(id: string): string {
  return PAGE_ALIASES[id] || id;
}

export function getVisiblePages(): PageDef[] {
  const showExp = showExperimentalPages();
  return PAGE_REGISTRY.filter((p) => showExp || p.tier !== 'experimental');
}

export function isPageVisible(id: string): boolean {
  const resolved = resolvePageId(id);
  const page = PAGE_BY_ID[resolved];
  if (!page) return false;
  if (page.tier === 'experimental' && !showExperimentalPages()) return false;
  return true;
}

export function pagesByLevel(level: PageLevel): PageDef[] {
  return getVisiblePages().filter((p) => p.level === level);
}

export const LEVEL_LABELS: Record<PageLevel, string> = {
  command: 'Command',
  intelligence: 'Intelligence',
  organism: 'Organism',
  operations: 'Operations',
  governance: 'Governance',
};
