import { lazy, type ComponentType } from 'react';
import { showExperimentalPages } from '../lib/featureFlags';
import type { PageContractStatus } from '../lib/pageContractAlignment';
import { getPageContractAlignment } from '../lib/pageContractAlignment';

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
  /** Conservative backend contract status for operator visibility. */
  contractStatus: PageContractStatus;
  /** Legacy compatibility surface; hidden from primary navigation after convergence. */
  legacy?: boolean;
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
  { id: 'application-coverage', label: 'Unified Application Coverage', tier: 'critical', level: 'command', component: L(() => import('./ApplicationCoverage'), 'ApplicationCoveragePage'), contractStatus: 'local-tool' },
  { id: 'command-intake', label: 'Command Intake', tier: 'critical', level: 'command', component: L(() => import('./CommandIntake'), 'CommandIntakePage'), contractStatus: 'backend-bound' },
  { id: 'system-command-center', label: 'System Command Center', tier: 'critical', level: 'command', component: L(() => import('./SystemCommandCenter'), 'SystemCommandCenterPage') , contractStatus: 'authoritative' },
  { id: 'system-situation', label: 'System Situation', tier: 'critical', level: 'command', component: L(() => import('./SystemSituation'), 'SystemSituationPage'), contractStatus: 'authoritative' },
  { id: 'control-plane-convergence', label: 'Control Plane Convergence', tier: 'critical', level: 'command', component: L(() => import('./ControlPlaneConvergence'), 'ControlPlaneConvergencePage'), contractStatus: 'authoritative' },
  { id: 'operational-command-surface', label: 'Operational Command Surface', tier: 'critical', level: 'command', component: L(() => import('./OperationalCommandSurface'), 'OperationalCommandSurfacePage'), contractStatus: 'backend-bound' },
  { id: 'execution-evidence', legacy: true, label: 'Receipt Propagation', tier: 'secondary', level: 'operations', component: L(() => import('./ExecutionEvidence'), 'ExecutionEvidencePage'), contractStatus: 'backend-bound' },
  { id: 'software-engineering', label: 'AI Software Engineering', tier: 'critical', level: 'operations', component: L(() => import('./SoftwareEngineering'), 'SoftwareEngineeringPage'), contractStatus: 'backend-bound' },
  { id: 'execution-detail', legacy: true, label: 'Execution Detail', tier: 'secondary', level: 'operations', component: L(() => import('./ExecutionDetail'), 'ExecutionDetailPage'), contractStatus: 'backend-bound' },
  { id: 'execution-ledger', legacy: true, label: 'Execution Ledger', tier: 'secondary', level: 'operations', component: L(() => import('./ExecutionLedger'), 'ExecutionLedgerPage'), contractStatus: 'backend-bound' },
  { id: 'reliability-operations', label: 'Reliability & Operations', tier: 'critical', level: 'operations', component: L(() => import('./ReliabilityOperations'), 'ReliabilityOperationsPage'), contractStatus: 'backend-bound' },
  { id: 'reconciliation-desk', legacy: true, label: 'Reconciliation Desk', tier: 'critical', level: 'operations', component: L(() => import('./ReconciliationDesk'), 'ReconciliationDeskPage'), contractStatus: 'backend-bound' },
  { id: 'connector-fabric', label: 'Connector Fabric', tier: 'critical', level: 'organism', component: L(() => import('./ConnectorFabric'), 'ConnectorFabricPage'), contractStatus: 'backend-bound' },
  { id: 'dashboard', label: 'Mission Control', tier: 'critical', level: 'command', component: L(() => import('./Dashboard'), 'DashboardPage') , contractStatus: getPageContractAlignment('dashboard').status },
  { id: 'capabilities', label: 'Capabilities', tier: 'critical', level: 'command', component: L(() => import('./Capabilities'), 'CapabilitiesPage') , contractStatus: 'backend-bound' },
  { id: 'platform-integration', label: 'Platform Integration Map', tier: 'critical', level: 'command', component: L(() => import('./PlatformIntegration'), 'PlatformIntegrationPage'), contractStatus: 'backend-bound' },
  { id: 'resource-catalog', label: 'Resource Catalog', tier: 'critical', level: 'organism', component: L(() => import('./ResourceCatalog'), 'ResourceCatalogPage'), contractStatus: 'backend-bound' },
  { id: 'capability-test-lab', label: 'Capability Test Lab', tier: 'critical', level: 'command', component: L(() => import('./CapabilityTestLab'), 'CapabilityTestLabPage') , contractStatus: 'backend-bound' },
  { id: 'system-testing-engine', label: 'System Testing Engine', tier: 'critical', level: 'operations', component: L(() => import('./SystemTestingEngine'), 'SystemTestingEnginePage'), contractStatus: 'backend-bound' },
  { id: 'failure-recovery-lab', legacy: true, label: 'Failure & Recovery Lab', tier: 'critical', level: 'command', component: L(() => import('./FailureRecoveryLab'), 'FailureRecoveryLabPage') , contractStatus: 'backend-bound' },
  { id: 'business-activation', label: 'Business Activation', tier: 'critical', level: 'command', component: L(() => import('./BusinessActivation'), 'BusinessActivationPage'), contractStatus: 'backend-bound' },
  { id: 'business-operating-control', label: 'Business Operating Control', tier: 'critical', level: 'command', component: L(() => import('./BusinessOperatingControl'), 'BusinessOperatingControlPage'), contractStatus: 'backend-bound' },
  { id: 'knowledge-evidence-review', label: 'Knowledge Evidence Review', tier: 'critical', level: 'governance', component: L(() => import('./KnowledgeEvidenceReviewCenter'), 'KnowledgeEvidenceReviewCenterPage'), contractStatus: 'backend-bound' },
  { id: 'sector-platform', label: 'Sector Platform', tier: 'critical', level: 'command', component: L(() => import('./SectorPlatform'), 'SectorPlatformPage'), contractStatus: 'backend-bound' },

  // ─── LEVEL 2 — INTELLIGENCE ───
  { id: 'ai-fabric', label: 'AI Fabric', tier: 'critical', level: 'intelligence', component: L(() => import('./AIFabric'), 'AIFabricPage'), contractStatus: 'backend-bound' },
  { id: 'master-architecture', label: 'Master Architecture', tier: 'critical', level: 'organism', component: L(() => import('./MasterArchitecture'), 'MasterArchitecturePage'), contractStatus: 'authoritative' },
  { id: 'platform-boundary', label: 'Platform Boundary', tier: 'critical', level: 'governance', component: L(() => import('./PlatformBoundary'), 'PlatformBoundaryPage'), contractStatus: 'authoritative' },
  { id: 'claim-provenance', label: 'Claim Provenance', tier: 'critical', level: 'governance', component: L(() => import('./ClaimProvenance'), 'ClaimProvenancePage'), contractStatus: 'authoritative' },
  { id: 'evidence-lineage', label: 'Evidence Lineage', tier: 'critical', level: 'governance', component: L(() => import('./EvidenceLineage'), 'EvidenceLineagePage'), contractStatus: 'authoritative' },
  { id: 'truth-assembly', label: 'Truth Assembly', tier: 'critical', level: 'governance', component: L(() => import('./TruthAssembly'), 'TruthAssemblyPage'), contractStatus: 'authoritative' },
  { id: 'truth-decision-readiness', label: 'Truth → Decision Readiness', tier: 'critical', level: 'governance', component: L(() => import('./TruthDecisionReadiness'), 'TruthDecisionReadinessPage'), contractStatus: 'authoritative' },
  { id: 'decision-context', label: 'Operator Decision Context', tier: 'critical', level: 'governance', component: L(() => import('./DecisionContext'), 'DecisionContextPage'), contractStatus: 'authoritative' },
  { id: 'governance-handoff', label: 'Governance Handoff', tier: 'critical', level: 'governance', component: L(() => import('./GovernanceHandoff'), 'GovernanceHandoffPage'), contractStatus: 'authoritative' },
  { id: 'governance-outcome', label: 'Governance Outcome', tier: 'critical', level: 'governance', component: L(() => import('./GovernanceOutcome'), 'GovernanceOutcomePage'), contractStatus: 'authoritative' },
  { id: 'surface-authority', label: 'Surface Authority', tier: 'critical', level: 'governance', component: L(() => import('./SurfaceAuthority'), 'SurfaceAuthorityPage'), contractStatus: 'authoritative' },
  { id: 'ai-control-plane', label: 'AI Control Plane', tier: 'critical', level: 'intelligence', component: L(() => import('./AIControlPlane'), 'AIControlPlanePage'), contractStatus: 'backend-bound' },
  { id: 'tool-governance', label: 'Tool Governance', tier: 'critical', level: 'intelligence', component: L(() => import('./ToolGovernance'), 'ToolGovernancePage'), contractStatus: 'backend-bound' },
  { id: 'organism-intelligence', label: 'Organism Intelligence', tier: 'critical', level: 'intelligence', component: L(() => import('./OrganismIntelligence'), 'OrganismIntelligencePage'), contractStatus: 'backend-bound' },
  { id: 'brain', label: 'AI Brain', tier: 'critical', level: 'intelligence', component: L(() => import('./AIBrain'), 'AIBrainPage') , contractStatus: getPageContractAlignment('brain').status },
  { id: 'council', label: 'Council', tier: 'critical', level: 'intelligence', component: L(() => import('./Council'), 'CouncilDecisionCenterPage') , contractStatus: getPageContractAlignment('council').status },
  { id: 'director', label: 'Director', tier: 'critical', level: 'intelligence', component: L(() => import('./Director'), 'DirectorPage') , contractStatus: getPageContractAlignment('director').status },
  { id: 'skill-ecosystem', label: 'Skill Ecosystem', tier: 'critical', level: 'intelligence', component: L(() => import('./SkillEcosystem'), 'SkillEcosystemPage'), contractStatus: 'backend-bound' },
  { id: 'workforce', legacy: true, label: 'AI Workforce', tier: 'critical', level: 'intelligence', component: L(() => import('./AIWorkforce'), 'AIWorkforcePage') , contractStatus: getPageContractAlignment('workforce').status },
  { id: 'workforce-operations', label: 'Workforce Operations', tier: 'critical', level: 'intelligence', component: L(() => import('./WorkforceOperations'), 'WorkforceOperationsPage') , contractStatus: 'backend-bound' },
  { id: 'governance-operations', label: 'Governance Operations', legacy: true, tier: 'critical', level: 'governance', component: L(() => import('./GovernanceOperations'), 'GovernanceOperationsPage') , contractStatus: 'backend-bound' },
  { id: 'approval-workbench', label: 'Approval Workbench', tier: 'critical', level: 'governance', component: L(() => import('./ApprovalWorkbench'), 'ApprovalWorkbenchPage'), contractStatus: 'backend-bound' },
  { id: 'security-governance', label: 'Security & Governance', tier: 'critical', level: 'governance', component: L(() => import('./SecurityGovernance'), 'SecurityGovernancePage'), contractStatus: 'backend-bound' },
  { id: 'execution', label: 'Execution', tier: 'critical', level: 'operations', component: L(() => import('./Execution'), 'ExecutionPage'), contractStatus: 'backend-bound' },
  { id: 'execution-operations', legacy: true, label: 'Execution Operations', tier: 'secondary', level: 'operations', component: L(() => import('./ExecutionOperations'), 'ExecutionOperationsPage') , contractStatus: 'backend-bound' },
  { id: 'intelligence-learning-operations', label: 'Intelligence & Learning', tier: 'critical', level: 'intelligence', component: L(() => import('./IntelligenceLearningOperations'), 'IntelligenceLearningOperationsPage') , contractStatus: 'backend-bound' },
  { id: 'certification-operations', label: 'Certification', tier: 'critical', level: 'governance', component: L(() => import('./CertificationOperations'), 'CertificationOperationsPage'), contractStatus: 'backend-bound' },
  { id: 'promotion-operations', label: 'Capability Promotion', tier: 'critical', level: 'governance', component: L(() => import('./PromotionOperations'), 'PromotionOperationsPage'), contractStatus: 'backend-bound' },
  { id: 'backend-integrity-operations', label: 'Backend Integrity', tier: 'critical', level: 'command', component: L(() => import('./BackendIntegrityOperations'), 'BackendIntegrityOperationsPage'), contractStatus: 'backend-bound' },
  { id: 'final-platform-certification', label: 'Final Platform Gate', tier: 'critical', level: 'governance', component: L(() => import('./FinalPlatformCertification'), 'FinalPlatformCertificationPage'), contractStatus: 'backend-bound' },
  { id: 'platform-certification', label: 'Platform Certification', tier: 'critical', level: 'command', component: L(() => import('./PlatformCertification'), 'PlatformCertificationPage'), contractStatus: 'backend-bound' },


  { id: 'metaengine', label: 'Meta Engine', tier: 'critical', level: 'intelligence', component: L(() => import('./MetaEngine'), 'MetaEnginePage') , contractStatus: getPageContractAlignment('metaengine').status },
  { id: 'orchestration-graph', label: 'Orchestration Graph', tier: 'critical', level: 'intelligence', component: L(() => import('./OrchestrationGraph'), 'OrchestrationGraphPage'), contractStatus: 'backend-bound' },
  { id: 'condition', label: 'Condition Engine', tier: 'secondary', level: 'intelligence', component: L(() => import('./ConditionEngine'), 'ConditionEnginePage') , contractStatus: getPageContractAlignment('condition').status },
  { id: 'aiengine', legacy: true, label: 'AI Center', tier: 'secondary', level: 'intelligence', component: L(() => import('./AIEngine'), 'AIEnginePage') , contractStatus: getPageContractAlignment('aiengine').status },
  { id: 'aichat', label: 'Intelligence Nexus', tier: 'critical', level: 'intelligence', component: L(() => import('./AIChat'), 'AIChatPage') , contractStatus: getPageContractAlignment('aichat').status },
  { id: 'aiprofiles', legacy: true, label: 'AI Profiles', tier: 'secondary', level: 'intelligence', component: L(() => import('./AIProfiles'), 'AIProfilesPage') , contractStatus: getPageContractAlignment('aiprofiles').status },

  // ─── LEVEL 3 — ORGANISM ───
  { id: 'architecture', label: 'Organism Map', tier: 'critical', level: 'organism', component: L(() => import('./SystemArchitecture'), 'SystemArchitecturePage') , contractStatus: getPageContractAlignment('architecture').status },
  { id: 'deployment-topology', label: 'Deployment Topology', tier: 'critical', level: 'organism', component: L(() => import('./DeploymentTopology'), 'DeploymentTopologyPage') , contractStatus: 'backend-bound' },
  { id: 'circulation', label: 'DFMO / Circulation', tier: 'critical', level: 'organism', component: L(() => import('./Circulation'), 'CirculationPage') , contractStatus: getPageContractAlignment('circulation').status },
  { id: 'fleet-intelligence', label: 'Fleet Intelligence', tier: 'critical', level: 'intelligence', component: L(() => import('./FleetIntelligence'), 'FleetIntelligencePage') , contractStatus: 'backend-bound' },
  { id: 'pulse', label: 'Pulse', tier: 'secondary', level: 'organism', component: L(() => import('./Pulse'), 'PulsePage') , contractStatus: getPageContractAlignment('pulse').status },
  { id: 'heartbeat', label: 'Heartbeat', tier: 'secondary', level: 'organism', component: L(() => import('./Heartbeat'), 'HeartbeatPage') , contractStatus: getPageContractAlignment('heartbeat').status },
  { id: 'events', label: 'Events', tier: 'secondary', level: 'organism', component: L(() => import('./EventDashboard'), 'EventDashboardPage') , contractStatus: getPageContractAlignment('events').status },
  { id: 'workflows', label: 'Workflows', tier: 'critical', level: 'organism', component: L(() => import('./Workflows'), 'WorkflowsPage') , contractStatus: getPageContractAlignment('workflows').status },
  { id: 'workflowruns', label: 'Workflow Runs', tier: 'critical', level: 'operations', component: L(() => import('./WorkflowRuns'), 'WorkflowRunsPage') , contractStatus: getPageContractAlignment('workflowruns').status },
  { id: 'posts', label: 'Posts', tier: 'critical', level: 'organism', component: L(() => import('./Posts'), 'PostsPage') , contractStatus: getPageContractAlignment('posts').status },
  { id: 'dataflow', label: 'System Data Flow', tier: 'critical', level: 'organism', component: L(() => import('./DataFlowVisualizer'), 'DataFlowVisualizerPage') , contractStatus: getPageContractAlignment('dataflow').status },
  { id: 'reflexes', label: 'Reflexes', tier: 'secondary', level: 'organism', component: L(() => import('./Reflexes'), 'ReflexesPage') , contractStatus: getPageContractAlignment('reflexes').status },
  { id: 'dreams', label: 'Dreams', tier: 'experimental', level: 'organism', component: L(() => import('./Dreams'), 'DreamsPage') , contractStatus: getPageContractAlignment('dreams').status },

  // ─── LEVEL 4 — OPERATIONS ───
  { id: 'incident', legacy: true, label: 'Incidents', tier: 'critical', level: 'operations', component: L(() => import('./IncidentCenter'), 'IncidentCenterPage') , contractStatus: getPageContractAlignment('incident').status },
  { id: 'guardian', label: 'Guardian', tier: 'critical', level: 'operations', component: L(() => import('./Guardian'), 'GuardianPage') , contractStatus: getPageContractAlignment('guardian').status },
  { id: 'livelogs', label: 'Live Logs / Traces', tier: 'critical', level: 'operations', component: L(() => import('./LiveLogs'), 'LiveLogsPage') , contractStatus: getPageContractAlignment('livelogs').status },
  { id: 'traces', label: 'Traces', tier: 'critical', level: 'operations', component: L(() => import('./Traces'), 'TracesPage') , contractStatus: getPageContractAlignment('traces').status },
  { id: 'monitoring', legacy: true, label: 'Monitoring', tier: 'experimental', level: 'operations', component: L(() => import('./Monitoring'), 'MonitoringPage') , contractStatus: getPageContractAlignment('monitoring').status },
  { id: 'prometheus', label: 'Prometheus', tier: 'experimental', level: 'operations', component: L(() => import('./PrometheusMetrics'), 'PrometheusMetricsPage') , contractStatus: getPageContractAlignment('prometheus').status },
  { id: 'predictions', label: 'Predictions / Experiments', tier: 'secondary', level: 'operations', component: L(() => import('./Predictions'), 'PredictionsPage') , contractStatus: getPageContractAlignment('predictions').status },
  { id: 'analytics', label: 'Analytics', tier: 'experimental', level: 'operations', component: L(() => import('./Analytics'), 'AnalyticsPage') , contractStatus: getPageContractAlignment('analytics').status },
  { id: 'apianalytics', label: 'API Analytics', tier: 'experimental', level: 'operations', component: L(() => import('./ApiAnalytics'), 'ApiAnalyticsPage') , contractStatus: getPageContractAlignment('apianalytics').status },
  { id: 'tasks', label: 'Tasks', tier: 'secondary', level: 'operations', component: L(() => import('./Tasks'), 'TasksPage') , contractStatus: getPageContractAlignment('tasks').status },
  { id: 'scheduler', label: 'Scheduler', tier: 'secondary', level: 'operations', component: L(() => import('./Scheduler'), 'SchedulerPage') , contractStatus: getPageContractAlignment('scheduler').status },

  // ─── LEVEL 5 — GOVERNANCE ───
  { id: 'autonomous', label: 'Autonomy', tier: 'critical', level: 'governance', component: L(() => import('./AutonomousLoop'), 'AutonomousLoopPage') , contractStatus: getPageContractAlignment('autonomous').status },
  { id: 'security', label: 'Security', legacy: true, tier: 'critical', level: 'governance', component: L(() => import('./Security'), 'SecurityPage') , contractStatus: getPageContractAlignment('security').status },
  { id: 'audit', label: 'Audit', tier: 'critical', level: 'governance', component: L(() => import('./AuditLogs'), 'AuditLogsPage') , contractStatus: getPageContractAlignment('audit').status },
  { id: 'settings', label: 'Operator Settings', tier: 'critical', level: 'governance', component: L(() => import('./Settings'), 'SettingsPage') , contractStatus: getPageContractAlignment('settings').status },
  { id: 'customer-settings', label: 'Customer Settings', tier: 'secondary', level: 'governance', component: L(() => import('./CustomerSettings'), 'CustomerSettingsPage') , contractStatus: 'local-tool' },
  { id: 'customer-organization', label: 'Customer Account & Organization', tier: 'critical', level: 'governance', component: L(() => import('./CustomerCapability'), 'CustomerOrganizationPage'), contractStatus: 'unbound' },
  { id: 'customer-billing', label: 'Customer Plans & Billing', tier: 'critical', level: 'governance', component: L(() => import('./CustomerBilling'), 'CustomerBillingPage'), contractStatus: 'backend-bound' },
  { id: 'customer-support', label: 'Customer Support & Escalations', tier: 'critical', level: 'operations', component: L(() => import('./CustomerCapability'), 'CustomerSupportPage'), contractStatus: 'unbound' },
  { id: 'customer-team', label: 'Customer Profile, Team & Roles', tier: 'critical', level: 'governance', component: L(() => import('./CustomerCapability'), 'CustomerTeamPage'), contractStatus: 'unbound' },
  { id: 'customer-privacy', label: 'Customer Privacy & Data Requests', tier: 'critical', level: 'governance', component: L(() => import('./CustomerCapability'), 'CustomerPrivacyPage'), contractStatus: 'unbound' },
  { id: 'customer-activity', label: 'Customer Activity History', tier: 'critical', level: 'operations', component: L(() => import('./CustomerCapability'), 'CustomerActivityPage'), contractStatus: 'backend-bound' },
  { id: 'customer-workflow-preview', label: 'Customer Workflow Preview Lab', tier: 'critical', level: 'operations', component: L(() => import('./CustomerCapability'), 'CustomerWorkflowPreviewPage'), contractStatus: 'local-tool' },
  { id: 'workspaces', label: 'Workspaces', legacy: true, tier: 'critical', level: 'governance', component: L(() => import('./Workspaces'), 'WorkspacesPage') , contractStatus: getPageContractAlignment('workspaces').status },
  { id: 'users', label: 'Users', legacy: true, tier: 'secondary', level: 'governance', component: L(() => import('./Users'), 'UsersPage') , contractStatus: getPageContractAlignment('users').status },
  { id: 'tenants', label: 'Tenants', legacy: true, tier: 'secondary', level: 'governance', component: L(() => import('./Tenants'), 'TenantsPage') , contractStatus: getPageContractAlignment('tenants').status },
  { id: 'apimanager', label: 'API Keys', tier: 'secondary', level: 'governance', component: L(() => import('./APIManager'), 'APIManagerPage') , contractStatus: getPageContractAlignment('apimanager').status },

  // ─── Secondary / integrations (organism organs) ───
  { id: 'brands', label: 'Brands', tier: 'secondary', level: 'organism', component: L(() => import('./Brands'), 'BrandsPage') , contractStatus: getPageContractAlignment('brands').status },
  { id: 'integrations', label: 'Plugins / Integrations', tier: 'secondary', level: 'organism', component: L(() => import('./Integrations'), 'IntegrationsPage') , contractStatus: getPageContractAlignment('integrations').status },
  { id: 'social', label: 'Social Accounts', tier: 'secondary', level: 'organism', component: L(() => import('./SocialAccounts'), 'SocialAccountsPage') , contractStatus: getPageContractAlignment('social').status },
  { id: 'notifications', label: 'Notifications', tier: 'secondary', level: 'operations', component: L(() => import('./Notifications'), 'NotificationsPage') , contractStatus: getPageContractAlignment('notifications').status },
  { id: 'messenger', label: 'Messenger', tier: 'secondary', level: 'operations', component: L(() => import('./Messenger'), 'MessengerPage') , contractStatus: getPageContractAlignment('messenger').status },
  { id: 'knowledge', label: 'Knowledge Base', tier: 'secondary', level: 'intelligence', component: L(() => import('./KnowledgeBase'), 'KnowledgeBasePage') , contractStatus: getPageContractAlignment('knowledge').status },
  { id: 'features', label: 'Features', tier: 'secondary', level: 'governance', component: L(() => import('./Features'), 'FeaturesPage') , contractStatus: getPageContractAlignment('features').status },
  { id: 'competitors', label: 'Competitors', tier: 'secondary', level: 'operations', component: L(() => import('./Competitors'), 'CompetitorsPage') , contractStatus: getPageContractAlignment('competitors').status },
  { id: 'quality', label: 'Content Quality', tier: 'secondary', level: 'operations', component: L(() => import('./ContentQuality'), 'ContentQualityPage') , contractStatus: getPageContractAlignment('quality').status },
  { id: 'content', label: 'Content Engine', tier: 'secondary', level: 'organism', component: L(() => import('./ContentEngine'), 'ContentEnginePage') , contractStatus: getPageContractAlignment('content').status },
  { id: 'github', label: 'GitHub', tier: 'secondary', level: 'organism', component: L(() => import('./GitHubConnector'), 'GitHubConnectorPage') , contractStatus: getPageContractAlignment('github').status },
  { id: 'rules', label: 'Rules and Automation', tier: 'secondary', level: 'intelligence', component: L(() => import('./RuleBuilder'), 'RuleBuilderPage') , contractStatus: getPageContractAlignment('rules').status },

  // ─── Experimental shells ───
  { id: 'switch', label: 'Universal Switch', tier: 'critical', level: 'governance', component: L(() => import('./UniversalSwitch'), 'UniversalSwitchPage') , contractStatus: getPageContractAlignment('switch').status },
  { id: 'email-triage', label: 'Personal Email Triage', tier: 'critical', level: 'operations', component: L(() => import('./EmailTriage'), 'EmailTriagePage'), contractStatus: 'backend-bound' },
  { id: 'email', label: 'Email Service', tier: 'secondary', level: 'organism', component: L(() => import('./EmailService'), 'EmailServicePage') , contractStatus: getPageContractAlignment('email').status },
  { id: 'pdf', label: 'PDF Tools', tier: 'secondary', level: 'organism', component: L(() => import('./PDFMerger'), 'PDFMergerPage') , contractStatus: getPageContractAlignment('pdf').status },
  { id: 'payload', label: 'Payload Inspector', tier: 'experimental', level: 'operations', component: L(() => import('./PayloadInspector'), 'PayloadInspectorPage') , contractStatus: 'local-tool' },
  { id: 'marketplace', label: 'Marketplace', tier: 'secondary', level: 'organism', component: L(() => import('./Marketplace'), 'MarketplacePage') , contractStatus: getPageContractAlignment('marketplace').status },
  { id: 'mis', label: 'MIS Manager', tier: 'experimental', level: 'operations', component: L(() => import('./MISManager'), 'MISManagerPage') , contractStatus: getPageContractAlignment('mis').status },
  { id: 'community', label: 'Community', tier: 'secondary', level: 'intelligence', component: L(() => import('./CommunityCouncil'), 'CommunityCouncilPage') , contractStatus: getPageContractAlignment('community').status },
  { id: 'servicedetail', label: 'Service Details', tier: 'secondary', level: 'organism', component: L(() => import('./ServiceDetail'), 'ServiceDetailPage') , contractStatus: getPageContractAlignment('servicedetail').status },
];

export const PAGE_BY_ID = Object.fromEntries(PAGE_REGISTRY.map((p) => [p.id, p]));

/** Alias map so old App switch ids still resolve */
export const PAGE_ALIASES: Record<string, string> = {
  executionoperations: 'execution',
  executiondetail: 'execution',
  executionevidence: 'execution',
  executionledger: 'execution',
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
  intake: 'command-intake',
  commandintake: 'command-intake',
  organismintel: 'organism-intelligence',
  readiness: 'organism-intelligence',
  missioncontrol: 'system-command-center',
  commandcenter: 'system-command-center',
  systemcommandcenter: 'system-command-center',
  mission: 'dashboard',
  braincenter: 'brain',
  brain: 'brain',
  workforce: 'ai-fabric',
  aiworkforce: 'ai-fabric',
  aicenter: 'ai-fabric',
  aiprofiles: 'ai-fabric',
  aiengine: 'ai-fabric',
  organismmap: 'architecture',
  organism: 'architecture',
  dfmo: 'circulation',
  traces: 'traces',
  logs: 'livelogs',
  experiments: 'predictions',
  auditlogs: 'audit',
  monitoring: 'reliability-operations',
  incident: 'reliability-operations',
  reconciliationdesk: 'reliability-operations',
  failurerecoverylab: 'reliability-operations',
  security: 'security-governance',
  tenants: 'security-governance',
  users: 'security-governance',
  governanceoperations: 'security-governance',
};

export function resolvePageId(id: string): string {
  return PAGE_ALIASES[id] || id;
}

export function getVisiblePages(): PageDef[] {
  const showExp = showExperimentalPages();
  return PAGE_REGISTRY.filter((p) => !p.legacy && (showExp || p.tier !== 'experimental'));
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
