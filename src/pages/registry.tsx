import { lazy, type ComponentType } from 'react';
import { showExperimentalPages } from '../lib/featureFlags';

export type PageTier = 'critical' | 'secondary' | 'experimental';

export interface PageDef {
  id: string;
  label: string;
  tier: PageTier;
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
 * Tier guides sidebar curation and production focus.
 */
export const PAGE_REGISTRY: PageDef[] = [
  // Critical operator surfaces
  { id: 'dashboard', label: 'Dashboard', tier: 'critical', component: L(() => import('./Dashboard'), 'DashboardPage') },
  { id: 'council', label: 'Council', tier: 'critical', component: L(() => import('./Council'), 'CouncilDecisionCenterPage') },
  { id: 'guardian', label: 'Guardian', tier: 'critical', component: L(() => import('./Guardian'), 'GuardianPage') },
  { id: 'incident', label: 'Incidents', tier: 'critical', component: L(() => import('./IncidentCenter'), 'IncidentCenterPage') },
  { id: 'director', label: 'Director', tier: 'critical', component: L(() => import('./Director'), 'DirectorPage') },
  { id: 'metaengine', label: 'Meta Engine', tier: 'critical', component: L(() => import('./MetaEngine'), 'MetaEnginePage') },
  { id: 'circulation', label: 'Circulation', tier: 'critical', component: L(() => import('./Circulation'), 'CirculationPage') },
  { id: 'posts', label: 'Posts', tier: 'critical', component: L(() => import('./Posts'), 'PostsPage') },
  { id: 'workflows', label: 'Workflows', tier: 'critical', component: L(() => import('./Workflows'), 'WorkflowsPage') },
  { id: 'livelogs', label: 'Live Logs', tier: 'critical', component: L(() => import('./LiveLogs'), 'LiveLogsPage') },
  { id: 'settings', label: 'Settings', tier: 'critical', component: L(() => import('./Settings'), 'SettingsPage') },

  // Secondary
  { id: 'brain', label: 'AI Brain', tier: 'secondary', component: L(() => import('./AIBrain'), 'AIBrainPage') },
  { id: 'aiengine', label: 'AI Engine', tier: 'secondary', component: L(() => import('./AIEngine'), 'AIEnginePage') },
  { id: 'aichat', label: 'AI Chat', tier: 'secondary', component: L(() => import('./AIChat'), 'AIChatPage') },
  { id: 'pulse', label: 'Pulse', tier: 'secondary', component: L(() => import('./Pulse'), 'PulsePage') },
  { id: 'heartbeat', label: 'Heartbeat', tier: 'secondary', component: L(() => import('./Heartbeat'), 'HeartbeatPage') },
  { id: 'reflexes', label: 'Reflexes', tier: 'secondary', component: L(() => import('./Reflexes'), 'ReflexesPage') },
  { id: 'dreams', label: 'Dreams', tier: 'secondary', component: L(() => import('./Dreams'), 'DreamsPage') },
  { id: 'analytics', label: 'Analytics', tier: 'secondary', component: L(() => import('./Analytics'), 'AnalyticsPage') },
  { id: 'apianalytics', label: 'API Analytics', tier: 'secondary', component: L(() => import('./ApiAnalytics'), 'ApiAnalyticsPage') },
  { id: 'monitoring', label: 'Monitoring', tier: 'secondary', component: L(() => import('./Monitoring'), 'MonitoringPage') },
  { id: 'brands', label: 'Brands', tier: 'secondary', component: L(() => import('./Brands'), 'BrandsPage') },
  { id: 'scheduler', label: 'Scheduler', tier: 'secondary', component: L(() => import('./Scheduler'), 'SchedulerPage') },
  { id: 'tasks', label: 'Tasks', tier: 'secondary', component: L(() => import('./Tasks'), 'TasksPage') },
  { id: 'messenger', label: 'Messenger', tier: 'secondary', component: L(() => import('./Messenger'), 'MessengerPage') },
  { id: 'integrations', label: 'Integrations', tier: 'secondary', component: L(() => import('./Integrations'), 'IntegrationsPage') },
  { id: 'security', label: 'Security', tier: 'secondary', component: L(() => import('./Security'), 'SecurityPage') },
  { id: 'users', label: 'Users', tier: 'secondary', component: L(() => import('./Users'), 'UsersPage') },
  { id: 'tenants', label: 'Tenants', tier: 'secondary', component: L(() => import('./Tenants'), 'TenantsPage') },
  { id: 'auditlogs', label: 'Audit Logs', tier: 'secondary', component: L(() => import('./AuditLogs'), 'AuditLogsPage') },
  { id: 'notifications', label: 'Notifications', tier: 'secondary', component: L(() => import('./Notifications'), 'NotificationsPage') },
  { id: 'workflowruns', label: 'Workflow Runs', tier: 'secondary', component: L(() => import('./WorkflowRuns'), 'WorkflowRunsPage') },
  { id: 'prometheus', label: 'Prometheus', tier: 'secondary', component: L(() => import('./PrometheusMetrics'), 'PrometheusMetricsPage') },
  { id: 'knowledge', label: 'Knowledge', tier: 'secondary', component: L(() => import('./KnowledgeBase'), 'KnowledgeBasePage') },
  { id: 'rules', label: 'Rule Builder', tier: 'secondary', component: L(() => import('./RuleBuilder'), 'RuleBuilderPage') },
  { id: 'condition', label: 'Condition', tier: 'secondary', component: L(() => import('./ConditionEngine'), 'ConditionEnginePage') },
  { id: 'content', label: 'Content Engine', tier: 'secondary', component: L(() => import('./ContentEngine'), 'ContentEnginePage') },
  { id: 'autonomous', label: 'Autonomous Loop', tier: 'secondary', component: L(() => import('./AutonomousLoop'), 'AutonomousLoopPage') },
  { id: 'predictions', label: 'Predictions', tier: 'secondary', component: L(() => import('./Predictions'), 'PredictionsPage') },
  { id: 'quality', label: 'Content Quality', tier: 'secondary', component: L(() => import('./ContentQuality'), 'ContentQualityPage') },
  { id: 'competitors', label: 'Competitors', tier: 'secondary', component: L(() => import('./Competitors'), 'CompetitorsPage') },
  { id: 'github', label: 'GitHub', tier: 'secondary', component: L(() => import('./GitHubConnector'), 'GitHubConnectorPage') },
  { id: 'apimanager', label: 'API Keys', tier: 'secondary', component: L(() => import('./APIManager'), 'APIManagerPage') },
  { id: 'aiprofiles', label: 'AI Profiles', tier: 'secondary', component: L(() => import('./AIProfiles'), 'AIProfilesPage') },
  { id: 'social', label: 'Social Accounts', tier: 'secondary', component: L(() => import('./SocialAccounts'), 'SocialAccountsPage') },
  { id: 'features', label: 'Features', tier: 'secondary', component: L(() => import('./Features'), 'FeaturesPage') },

  // Experimental / lower priority shells
  { id: 'switch', label: 'Universal Switch', tier: 'experimental', component: L(() => import('./UniversalSwitch'), 'UniversalSwitchPage') },
  { id: 'email', label: 'Email Service', tier: 'experimental', component: L(() => import('./EmailService'), 'EmailServicePage') },
  { id: 'pdf', label: 'PDF Merger', tier: 'experimental', component: L(() => import('./PDFMerger'), 'PDFMergerPage') },
  { id: 'payload', label: 'Payload Inspector', tier: 'experimental', component: L(() => import('./PayloadInspector'), 'PayloadInspectorPage') },
  { id: 'marketplace', label: 'Marketplace', tier: 'experimental', component: L(() => import('./Marketplace'), 'MarketplacePage') },
  { id: 'mis', label: 'MIS Manager', tier: 'experimental', component: L(() => import('./MISManager'), 'MISManagerPage') },
  { id: 'events', label: 'Event Dashboard', tier: 'experimental', component: L(() => import('./EventDashboard'), 'EventDashboardPage') },
  { id: 'community', label: 'Community Council', tier: 'experimental', component: L(() => import('./CommunityCouncil'), 'CommunityCouncilPage') },
  { id: 'dataflow', label: 'Data Flow', tier: 'experimental', component: L(() => import('./DataFlowVisualizer'), 'DataFlowVisualizerPage') },
  { id: 'architecture', label: 'Architecture', tier: 'experimental', component: L(() => import('./SystemArchitecture'), 'SystemArchitecturePage') },
  { id: 'servicedetail', label: 'Service Detail', tier: 'experimental', component: L(() => import('./ServiceDetail'), 'ServiceDetailPage') },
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
