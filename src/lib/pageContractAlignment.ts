/**
 * Generated Command Center backend-alignment metadata.
 * This is deliberately conservative: backend-bound does not mean every mutation is
 * already governed by the Action Kernel. legacyMutation explicitly identifies pages
 * whose current UI mutation still calls a named API mutation rather than a KCPG
 * governed command.
 */
export type PageContractStatus = 'authoritative' | 'backend-bound' | 'legacy-mutation' | 'local-tool' | 'unbound';
export interface PageContractAlignment {
  status: PageContractStatus;
  apiMethods: readonly string[];
  mutationMethods: readonly string[];
  notes: string;
}

export const PAGE_CONTRACT_ALIGNMENT: Record<string, PageContractAlignment> = {
  "customer-settings": { status: "local-tool", apiMethods: [], mutationMethods: [], notes: "Browser-local personal preferences plus read-only authoritative session context; no server-side profile/workspace mutation is claimed." },
  "command-intake": { status: "backend-bound", apiMethods: ["getControlCommands"], mutationMethods: [], notes: "Local deterministic intent interpretation over the governed command registry. Preview never dispatches. Execution uses the existing governed command pipeline and still requires live KCPG advertisement, role/scope/workspace authority and explicit operator confirmation." },
  "organism-intelligence": { status: "backend-bound", apiMethods: ["getDirectorStatus", "getAIControlPlaneSnapshot", "getDirectorOodaState", "getContentQueue", "getMetaStatus", "getConditionHealth", "getGuardianStatus", "getCouncilStats", "getWorkforceExecutionStatus", "getAIProfiles", "getConnectorFabricReadModel"], mutationMethods: [], notes: "Read-only readiness projection. Each card derives its state only from explicit backend fields; missing or unrecognized readiness stays UNKNOWN. Configuration is never promoted to READY." },
  "dashboard": { status: "authoritative", apiMethods: ["getCommandCenterSituation", "getDashboardLive", "getGatewayObservability", "getGatewaySlo"], mutationMethods: [], notes: "Uses the command-center authoritative aggregate." },
  "resource-catalog": { status: "backend-bound", apiMethods: ["getProviderCatalog", "getConnectorFabricReadModel", "getCapabilities", "getWorkspaces"], mutationMethods: [], notes: "Read-only resource inventory projection. Runtime records remain authoritative-backend observations; contract vocabulary does not imply live existence." },
  "brain": { status: "backend-bound", apiMethods: ["getOrganismMind", "getAIProfiles", "getAIConfig", "getAIControlPlaneSnapshot", "getCapabilities", "getSystemHealth"], mutationMethods: [], notes: "Read-only workspace cognitive observability. Mind events, workspace AI profiles, routing configuration, AI resource projection, sector-pack capability rows and gateway health are projected from existing contracts. The canonical cognition lane is static contract metadata. Neural topology, live cognition, model performance, training, memory and learning telemetry are not exposed and are never synthesized." },
  "council": { status: "backend-bound", apiMethods: ["getCouncilHistory", "getCouncilMembers", "getCouncilStats"], mutationMethods: [], notes: "Page reads through the centralized KCPG API client; verify route provenance and payload semantics." },
  "director": { status: "backend-bound", apiMethods: ["getDirectorBriefing", "getDirectorStatus", "getDirectorTasks"], mutationMethods: [], notes: "Page reads through the centralized KCPG API client; verify route provenance and payload semantics." },
  "workforce": { status: "backend-bound", apiMethods: ["getWorkforceExecutionStatus", "getAutonomousWorkforceBridgeStatus", "getCommandCenterReadModel"], mutationMethods: [], notes: "Read-only AI Workforce control surface. Uses existing runtime/read-model contracts; no agent mutation or execution is exposed." },
  "metaengine": { status: "backend-bound", apiMethods: ["getMetaEngines", "getMetaIncidents", "getMetaStatus"], mutationMethods: ["meta.diagnose", "meta.heal"], notes: "Meta diagnosis and healing now dispatch through governed KCPG commands." },
  "condition": { status: "backend-bound", apiMethods: ["evaluateConditionProbe", "getConditionBaselines", "getConditionDecisions", "getConditionExperiments", "getConditionHealth"], mutationMethods: [], notes: "Adds a workspace-authorized, read-only sample-event evaluation using the backend condition evaluator; it never runs actions or changes experiments." },
  "aiengine": { status: "backend-bound", apiMethods: ["aiChat", "getAIConfig"], mutationMethods: [], notes: "Page reads through the centralized KCPG API client; verify route provenance and payload semantics." },
  "aichat": { status: "backend-bound", apiMethods: ["aiChat"], mutationMethods: [], notes: "Page reads through the centralized KCPG API client; verify route provenance and payload semantics." },
  "aiprofiles": { status: "backend-bound", apiMethods: ["getAIProfiles"], mutationMethods: ["ai_profile.create"], notes: "AI profile creation now dispatches through governed KCPG command ai_profile.create." },
  "architecture": { status: "authoritative", apiMethods: ["getCommandCenterSituation"], mutationMethods: [], notes: "Uses the command-center authoritative aggregate." },
  "circulation": { status: "backend-bound", apiMethods: ["getCirculationBlockages", "getCirculationHistory", "getCirculationSnapshot"], mutationMethods: ["circulation.check", "circulation.heal"], notes: "Circulation check/heal now dispatch through governed KCPG commands." },
  "pulse": { status: "backend-bound", apiMethods: ["getPulseAlerts", "getPulseStagnated", "getPulseStatus", "getPulseTables"], mutationMethods: ["pulse.thresholds.update"], notes: "Pulse threshold mutation now dispatches through governed KCPG." },
  "heartbeat": { status: "backend-bound", apiMethods: ["getHeartbeatHistory", "getHeartbeatServices", "getHeartbeatStatus", "getOrganismVitals"], mutationMethods: [], notes: "Page reads through the centralized KCPG API client; verify route provenance and payload semantics." },
  "events": { status: "backend-bound", apiMethods: ["getEvents"], mutationMethods: [], notes: "Page reads through the centralized KCPG API client; verify route provenance and payload semantics." },
  "workflows": { status: "backend-bound", apiMethods: ["getWorkflows"], mutationMethods: [], notes: "Workspace-scoped scheduler status projection. Legacy global run/pause actions are disabled; per-brand execution remains on Scheduler through governed commands." },
  "workflowruns": { status: "backend-bound", apiMethods: ["getWorkflowHistory"], mutationMethods: ["workflow.job.cancel"], notes: "Canonical run projection; explicitly identified pending durable jobs can be cancelled through the workspace-scoped KCPG command. Other run states remain observational." },
  "posts": { status: "backend-bound", apiMethods: ["getBrands", "getPosts", "getPostsPerformance"], mutationMethods: ["posts.create_draft", "posts.delete", "posts.retry"], notes: "Draft creation, deletion and failed-post retry use governed KCPG commands; live publication remains a separate Action Kernel workflow." },
  "dataflow": { status: "backend-bound", apiMethods: ["getOrganismBody"], mutationMethods: [], notes: "Page reads through the centralized KCPG API client; verify route provenance and payload semantics." },
  "reflexes": { status: "backend-bound", apiMethods: ["getGuardianIssues", "getGuardianStatus", "getOrganismHands", "getReflexTriggers", "setLockdownMode"], mutationMethods: ["autonomy.mode.set"], notes: "Reads are backend-bound; one or more UI mutations still use named API mutations and should converge on KCPG/Action Kernel governance." },
  "dreams": { status: "backend-bound", apiMethods: ["getDreamInsights", "getDreamLearningCurve", "getDreamPatterns", "getDreamsStatus", "getOrganismSleep"], mutationMethods: ["dreams.insight.apply"], notes: "Dream insight application now dispatches through governed KCPG." },
  "incident": { status: "backend-bound", apiMethods: ["getGuardianIssues", "getMetaIncidents", "runMetaDiagnose"], mutationMethods: [], notes: "Incident neutralization now dispatches through the governed KCPG guardian.incident.neutralize command; diagnosis remains observational." },
  "guardian": { status: "backend-bound", apiMethods: ["addGuardianBlocklistIp", "getGuardianBlocklist", "getGuardianIssues", "getGuardianStatus", "getRecentLogs", "removeGuardianBlocklistIp", "scanGuardian", "setLockdownMode", "triggerSecurityScan"], mutationMethods: ["guardian.blocklist.add", "guardian.blocklist.remove", "guardian.scan", "guardian.lockdown", "guardian.security_scan"], notes: "Reads are backend-bound; one or more UI mutations still use named API mutations and should converge on KCPG/Action Kernel governance." },
  "livelogs": { status: "backend-bound", apiMethods: ["getLogStats", "getRecentLogs", "getTracesRecent"], mutationMethods: [], notes: "Page reads through the centralized KCPG API client; verify route provenance and payload semantics." },
  "traces": { status: "backend-bound", apiMethods: ["getTracesRecent"], mutationMethods: [], notes: "Page reads through the centralized KCPG API client; verify route provenance and payload semantics." },
  "monitoring": { status: "backend-bound", apiMethods: ["getMonitoringStats"], mutationMethods: [], notes: "Page reads through the centralized KCPG API client; verify route provenance and payload semantics." },
  "prometheus": { status: "backend-bound", apiMethods: ["getMetrics", "request"], mutationMethods: [], notes: "Page reads through the centralized KCPG API client; verify route provenance and payload semantics." },
  "predictions": { status: "backend-bound", apiMethods: ["getEngagementForecast", "getOptimalPostingTimes", "getPredictionConfidence"], mutationMethods: [], notes: "Page reads through the centralized KCPG API client; verify route provenance and payload semantics." },
  "analytics": { status: "backend-bound", apiMethods: ["getAnalyticsPerformance"], mutationMethods: [], notes: "Page reads through the centralized KCPG API client; verify route provenance and payload semantics." },
  "apianalytics": { status: "backend-bound", apiMethods: ["getAnalyticsPerformance", "getMetrics"], mutationMethods: [], notes: "Page reads through the centralized KCPG API client; verify route provenance and payload semantics." },
  "tasks": { status: "backend-bound", apiMethods: ["getDirectorTasks"], mutationMethods: ["director.task.approve", "director.task.reject", "director.task.verify_outcome"], notes: "Pending Director tasks can be approved or rejected; completed tasks with structured criteria can be reconciled against fresh observer evidence through governed KCPG commands. Generic task enqueue remains unavailable." },
  "scheduler": { status: "backend-bound", apiMethods: ["getSchedule"], mutationMethods: ["triggerBrandPost"], notes: "Per-brand immediate post triggering is workspace-guarded by the backend. Schedule create/edit/pause/resume remain unavailable until complete governed contracts are exposed." },
  "autonomous": { status: "backend-bound", apiMethods: ["getAutonomousLoop", "getAutonomyStatus", "getCircuitBreakers", "getLearnedPatterns", "resetCircuitBreaker", "setAutonomyMode"], mutationMethods: ["autonomy.circuit_breaker.reset", "autonomy.mode.set"], notes: "Reads are backend-bound; one or more UI mutations still use named API mutations and should converge on KCPG/Action Kernel governance." },
  "security": { status: "backend-bound", apiMethods: ["getAlerts", "getDeepHealth", "getKeys", "getRateLimits", "getSystemHealth"], mutationMethods: [], notes: "Page reads through the centralized KCPG API client; verify route provenance and payload semantics." },
  "audit": { status: "backend-bound", apiMethods: ["getAuditLogs"], mutationMethods: [], notes: "Page reads through the centralized KCPG API client; verify route provenance and payload semantics." },
  "settings": { status: "backend-bound", apiMethods: ["getSystemHealth", "switchWorkspace"], mutationMethods: [], notes: "Reads system health and re-binds the workspace session. Local display preferences remain browser-local; no server-side settings mutation is claimed." },
  "workspaces": { status: "backend-bound", apiMethods: ["getWorkspaces", "switchWorkspace"], mutationMethods: ["workspace.create"], notes: "Workspace creation now dispatches through governed KCPG; session switching remains a client/session binding operation." },
  "users": { status: "backend-bound", apiMethods: ["getUsers"], mutationMethods: [], notes: "Page reads through the centralized KCPG API client; verify route provenance and payload semantics." },
  "tenants": { status: "backend-bound", apiMethods: ["getTenants"], mutationMethods: [], notes: "Page reads through the centralized KCPG API client; verify route provenance and payload semantics." },
  "apimanager": { status: "backend-bound", apiMethods: ["getKeys"], mutationMethods: ["api_key.generate", "api_key.revoke"], notes: "API key generation and revocation now dispatch through governed KCPG commands." },
  "brands": { status: "backend-bound", apiMethods: ["getBrands"], mutationMethods: ["brand.create"], notes: "Brand creation now dispatches through governed KCPG." },
  "integrations": { status: "backend-bound", apiMethods: ["getIntegrations", "getPlugins"], mutationMethods: [], notes: "Page reads through the centralized KCPG API client; verify route provenance and payload semantics." },
  "social": { status: "backend-bound", apiMethods: ["getSocialAccounts", "getTwitterProviderStatus"], mutationMethods: ["social_account.create", "social_account.health_check"], notes: "Social account creation and health checks now dispatch through governed KCPG." },
  "notifications": { status: "backend-bound", apiMethods: ["getNotifications"], mutationMethods: [], notes: "Page reads through the centralized KCPG API client; verify route provenance and payload semantics." },
  "messenger": { status: "backend-bound", apiMethods: ["getMessages"], mutationMethods: [], notes: "Page reads through the centralized KCPG API client; verify route provenance and payload semantics." },
  "knowledge": { status: "backend-bound", apiMethods: ["getKnowledge"], mutationMethods: ["knowledge.create"], notes: "Knowledge indexing now dispatches through governed KCPG." },
  "features": { status: "backend-bound", apiMethods: ["getFeatures"], mutationMethods: [], notes: "Page reads through the centralized KCPG API client; verify route provenance and payload semantics." },
  "competitors": { status: "backend-bound", apiMethods: ["getCompetitorGaps", "getCompetitorOpportunities", "getCompetitorsList"], mutationMethods: [], notes: "Page reads through the centralized KCPG API client; verify route provenance and payload semantics." },
  "quality": { status: "backend-bound", apiMethods: ["getQualityHistory", "getQualityPosts"], mutationMethods: [], notes: "Page reads through the centralized KCPG API client; verify route provenance and payload semantics." },
  "content": { status: "backend-bound", apiMethods: ["getBotStatus", "getContentCandidates", "getContentQueue"], mutationMethods: ["content.candidate.stage", "posts.create_draft"], notes: "Candidate staging and candidate-to-draft creation use governed KCPG commands. Creating a draft never publishes; live dispatch remains a separate governed workflow." },
  "github": { status: "backend-bound", apiMethods: ["getRepos"], mutationMethods: ["guardian.scan"], notes: "Repository inventory remains read-only; the page can launch a governed Guardian scan against connected repositories. Repository mutations, webhook setup and manual sync await dedicated connector commands." },
  "ai-fabric": { status: "backend-bound", apiMethods: ["getAIProfiles", "getWorkforceExecutionStatus", "getCommandCenterReadModel"], mutationMethods: ["ai_profile.create"], notes: "AI Fabric can create workspace-scoped profiles through governed KCPG; agent/model/tool/run administration remains unavailable without authoritative resource contracts." },
  "rules": { status: "backend-bound", apiMethods: ["getBusinessAutomationRules"], mutationMethods: ["business_automation.rule.create", "business_automation.rule.update"], notes: "Rule creation and enable/disable updates use governed KCPG commands with admin authority, explicit confirmation, idempotency and transaction verification." },
  "switch": { status: "backend-bound", apiMethods: ["getOrganismHands"], mutationMethods: [], notes: "Page reads through the centralized KCPG API client; verify route provenance and payload semantics." },
  "email": { status: "backend-bound", apiMethods: ["getMessages"], mutationMethods: [], notes: "Page reads through the centralized KCPG API client; verify route provenance and payload semantics." },
  "pdf": { status: "backend-bound", apiMethods: ["getPlugins"], mutationMethods: [], notes: "Page reads through the centralized KCPG API client; verify route provenance and payload semantics." },
  "payload": { status: "local-tool", apiMethods: [], mutationMethods: [], notes: "Deliberately local-only syntax inspector. It does not claim to read a backend event stream or verify backend schemas; Protobuf validation requires a schema-aware decoder." },
  "marketplace": { status: "backend-bound", apiMethods: ["getPlugins"], mutationMethods: [], notes: "Page reads through the centralized KCPG API client; verify route provenance and payload semantics." },
  "mis": { status: "backend-bound", apiMethods: ["getPlugins"], mutationMethods: [], notes: "Page reads through the centralized KCPG API client; verify route provenance and payload semantics." },
  "community": { status: "backend-bound", apiMethods: ["getCouncilHistory", "getCouncilStats"], mutationMethods: ["council.vote"], notes: "Proposal votes dispatch through the registered governed KCPG council.vote command; proposal creation remains unavailable without a create contract." },
  "servicedetail": { status: "backend-bound", apiMethods: ["getServices"], mutationMethods: [], notes: "Page reads through the centralized KCPG API client; verify route provenance and payload semantics." },
};

export function getPageContractAlignment(pageId: string): PageContractAlignment {
  return PAGE_CONTRACT_ALIGNMENT[pageId] || { status: 'unbound', apiMethods: [], mutationMethods: [], notes: 'No alignment record.' };
}

export function getPageContractSummary(): Record<PageContractStatus, number> {
  const summary: Record<PageContractStatus, number> = {
    authoritative: 0,
    'backend-bound': 0,
    'legacy-mutation': 0,
    'local-tool': 0,
    unbound: 0,
  };
  for (const item of Object.values(PAGE_CONTRACT_ALIGNMENT)) summary[item.status] += 1;
  return summary;
}
