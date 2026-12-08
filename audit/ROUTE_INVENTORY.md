# KDO Command Center — Generated Route Inventory

Generated: 2026-12-08T00:09:48.027Z
Baseline commit: `1260b398` (audited snapshot, 117 routes).

Post-audit additions are tracked separately and are **not** part of the baseline totals below: `command-intake` (PR #197) and `organism-intelligence` (PR #199). The integrated tree therefore has 119 routes while this baseline snapshot remains 117. Do not overwrite the baseline with current numbers without recording the delta.

This inventory is derived mechanically from the page registry and the generated backend-alignment metadata, then scanned against page source. Classification is conservative: `REAL` means a registered page with a named data path and no detected mock marker; it does **not** prove the gateway route is live in this environment.

## Totals

| Metric | Value |
| --- | --- |
| Registered routes | 117 |
| Resolved page files | 117 |
| STUB | 21 |
| PARTIAL | 33 |
| DUPLICATE | 16 |
| REAL | 47 |
| static reference pages (no live data claimed) | 19 |

## Route inventory

Columns: **Purpose** is the generated contract note when one exists, otherwise the registered label. **Data** lists named API methods plus scanned call counts. **Actions** lists declared mutation commands and governed command references. **UX flags** count explicit unavailable/not-bound language and TODOs in the page source. A page is never marked REAL merely because it renders.

| Route | Purpose | Data | Actions / authority | Status | UX flags | Evidence file |
| --- | --- | --- | --- | --- | --- | --- |
| `application-coverage` | No alignment record. | — (0 api / 0 query) | —  | **STUB** · unbound | 2 unavailable · 0 todo · 0 fetch | src/pages/ApplicationCoverage/index.tsx |
| `backend-integrity-operations` | No alignment record. | — (7 api / 0 query) | —  | **PARTIAL** · unbound | 5 unavailable · 0 todo · 0 fetch | src/pages/BackendIntegrityOperations/index.tsx |
| `business-activation` | No alignment record. | — (6 api / 0 query) | — governed: onboarding.understand, onboarding.plan, onboarding.provision | **PARTIAL** · unbound | 12 unavailable · 0 todo · 0 fetch | src/pages/BusinessActivation/index.tsx |
| `business-operating-control` | No alignment record. | — (18 api / 0 query) | —  | **PARTIAL** · unbound | 6 unavailable · 0 todo · 0 fetch | src/pages/BusinessOperatingControl/index.tsx |
| `capabilities` | No alignment record. | — (2 api / 0 query) | —  | **PARTIAL** · unbound | 6 unavailable · 0 todo · 0 fetch | src/pages/Capabilities/index.tsx |
| `capability-test-lab` | No alignment record. | — (1 api / 0 query) | —  | **PARTIAL** · unbound | 14 unavailable · 0 todo · 0 fetch | src/pages/CapabilityTestLab/index.tsx |
| `control-plane-convergence` | No alignment record. | — (0 api / 0 query) | —  | **STUB** · unbound | 0 unavailable · 0 todo · 0 fetch | src/pages/ControlPlaneConvergence/index.tsx |
| `dashboard` | Uses the command-center authoritative aggregate. | getCommandCenterSituation, getDashboardLive, getGatewayObservability, getGatewaySlo (7 api / 5 query) | —  | **REAL** · authoritative | 22 unavailable · 0 todo · 0 fetch | src/pages/Dashboard/index.tsx |
| `failure-recovery-lab` *legacy* | No alignment record. | — (2 api / 0 query) | — governed: failure.scenario.execute, failure.run.recover, failure.run.verify | **DUPLICATE** · unbound | 11 unavailable · 0 todo · 0 fetch | src/pages/FailureRecoveryLab/index.tsx |
| `operational-command-surface` | No alignment record. | — (6 api / 0 query) | —  | **PARTIAL** · unbound | 3 unavailable · 0 todo · 0 fetch | src/pages/OperationalCommandSurface/index.tsx |
| `platform-certification` | No alignment record. | — (2 api / 0 query) | —  | **PARTIAL** · unbound | 2 unavailable · 0 todo · 0 fetch | src/pages/PlatformCertification/index.tsx |
| `platform-integration` | No alignment record. | — (0 api / 0 query) | —  | **STUB** · unbound | 9 unavailable · 0 todo · 0 fetch | src/pages/PlatformIntegration/index.tsx |
| `sector-platform` | No alignment record. | — (3 api / 0 query) | —  | **PARTIAL** · unbound | 3 unavailable · 0 todo · 0 fetch | src/pages/SectorPlatform/index.tsx |
| `system-command-center` | No alignment record. | — (11 api / 0 query) | —  | **PARTIAL** · unbound | 3 unavailable · 0 todo · 0 fetch | src/pages/SystemCommandCenter/index.tsx |
| `system-situation` | No alignment record. | — (3 api / 0 query) | —  | **PARTIAL** · unbound | 16 unavailable · 0 todo · 0 fetch | src/pages/SystemSituation/index.tsx |
| `apimanager` | API key generation and revocation now dispatch through governed KCPG commands. | getKeys (2 api / 1 query) | api_key.generate, api_key.revoke governed: api_key.generate, api_key.revoke | **REAL** · backend-bound | 5 unavailable · 0 todo · 0 fetch | src/pages/APIManager/index.tsx |
| `approval-workbench` | No alignment record. | — (3 api / 0 query) | —  | **PARTIAL** · unbound | 2 unavailable · 0 todo · 0 fetch | src/pages/ApprovalWorkbench/index.tsx |
| `audit` | Page reads through the centralized KCPG API client; verify route provenance and payload semantics. | getAuditLogs (1 api / 1 query) | —  | **REAL** · backend-bound | 1 unavailable · 0 todo · 0 fetch | src/pages/AuditLogs/index.tsx |
| `autonomous` | Reads are backend-bound; one or more UI mutations still use named API mutations and should converge on KCPG/Action Kernel governance. | getAutonomousLoop, getAutonomyStatus, getCircuitBreakers, getLearnedPatterns, resetCircuitBreaker, setAutonomyMode (4 api / 0 query) | autonomy.circuit_breaker.reset, autonomy.mode.set governed: autonomy.mode.set, autonomy.circuit_breaker.reset | **REAL** · backend-bound | 3 unavailable · 0 todo · 0 fetch | src/pages/AutonomousLoop/index.tsx |
| `certification-operations` | No alignment record. | — (6 api / 0 query) | —  | **PARTIAL** · unbound | 1 unavailable · 0 todo · 0 fetch | src/pages/CertificationOperations/index.tsx |
| `claim-provenance` | No alignment record. | — (1 api / 1 query) | —  | **PARTIAL** · unbound | 2 unavailable · 0 todo · 0 fetch | src/pages/ClaimProvenance/index.tsx |
| `customer-billing` | No alignment record. | — (0 api / 0 query) | —  | **STUB** · unbound | 7 unavailable · 0 todo · 0 fetch | src/pages/CustomerBilling/index.tsx |
| `customer-organization` | No alignment record. | — (0 api / 0 query) | —  | **STUB** · unbound | 14 unavailable · 0 todo · 0 fetch | src/pages/CustomerCapability/index.tsx |
| `customer-privacy` | No alignment record. | — (0 api / 0 query) | —  | **STUB** · unbound | 14 unavailable · 0 todo · 0 fetch | src/pages/CustomerCapability/index.tsx |
| `customer-settings` | Browser-local personal preferences plus read-only authoritative session context; no server-side profile/workspace mutation is claimed. | — (1 api / 1 query) | —  | **PARTIAL** · local-tool | 1 unavailable · 0 todo · 0 fetch | src/pages/CustomerSettings/index.tsx |
| `customer-team` | No alignment record. | — (0 api / 0 query) | —  | **STUB** · unbound | 14 unavailable · 0 todo · 0 fetch | src/pages/CustomerCapability/index.tsx |
| `decision-context` | No alignment record. | — (0 api / 0 query) | —  | **STUB** · unbound | 0 unavailable · 0 todo · 0 fetch | src/pages/DecisionContext/index.tsx |
| `evidence-lineage` | No alignment record. | — (0 api / 0 query) | —  | **STUB** · unbound | 0 unavailable · 0 todo · 0 fetch | src/pages/EvidenceLineage/index.tsx |
| `features` | Page reads through the centralized KCPG API client; verify route provenance and payload semantics. | getFeatures (1 api / 1 query) | —  | **REAL** · backend-bound | 1 unavailable · 0 todo · 0 fetch | src/pages/Features/index.tsx |
| `final-platform-certification` | No alignment record. | — (2 api / 0 query) | —  | **PARTIAL** · unbound | 3 unavailable · 0 todo · 0 fetch | src/pages/FinalPlatformCertification/index.tsx |
| `governance-handoff` | No alignment record. | — (0 api / 0 query) | —  | **STUB** · unbound | 0 unavailable · 0 todo · 0 fetch | src/pages/GovernanceHandoff/index.tsx |
| `governance-operations` *legacy* | No alignment record. | — (1 api / 0 query) | —  | **DUPLICATE** · unbound | 19 unavailable · 0 todo · 0 fetch | src/pages/GovernanceOperations/index.tsx |
| `governance-outcome` | No alignment record. | — (0 api / 0 query) | —  | **STUB** · unbound | 0 unavailable · 0 todo · 0 fetch | src/pages/GovernanceOutcome/index.tsx |
| `knowledge-evidence-review` | No alignment record. | — (8 api / 0 query) | —  | **PARTIAL** · unbound | 1 unavailable · 0 todo · 0 fetch | src/pages/KnowledgeEvidenceReviewCenter/index.tsx |
| `platform-boundary` | No alignment record. | — (0 api / 0 query) | —  | **STUB** · unbound | 0 unavailable · 0 todo · 0 fetch | src/pages/PlatformBoundary/index.tsx |
| `promotion-operations` | No alignment record. | — (3 api / 0 query) | —  | **PARTIAL** · unbound | 4 unavailable · 0 todo · 0 fetch | src/pages/PromotionOperations/index.tsx |
| `security` *legacy* | Page reads through the centralized KCPG API client; verify route provenance and payload semantics. | getAlerts, getDeepHealth, getKeys, getRateLimits, getSystemHealth (6 api / 5 query) | —  | **DUPLICATE** · backend-bound | 1 unavailable · 0 todo · 0 fetch | src/pages/Security/index.tsx |
| `security-governance` | No alignment record. | — (7 api / 0 query) | —  | **PARTIAL** · unbound | 7 unavailable · 0 todo · 0 fetch | src/pages/SecurityGovernance/index.tsx |
| `settings` | Page reads through the centralized KCPG API client; verify route provenance and payload semantics. | example (4 api / 0 query) | —  | **REAL** · backend-bound | 1 unavailable · 0 todo · 0 fetch | src/pages/Settings/index.tsx |
| `surface-authority` | No alignment record. | — (0 api / 0 query) | —  | **STUB** · unbound | 0 unavailable · 0 todo · 0 fetch | src/pages/SurfaceAuthority/index.tsx |
| `switch` | Page reads through the centralized KCPG API client; verify route provenance and payload semantics. | getOrganismHands (4 api / 4 query) | —  | **REAL** · backend-bound | 10 unavailable · 0 todo · 0 fetch | src/pages/UniversalSwitch/index.tsx |
| `tenants` *legacy* | Page reads through the centralized KCPG API client; verify route provenance and payload semantics. | getTenants (1 api / 1 query) | —  | **DUPLICATE** · backend-bound | 0 unavailable · 0 todo · 0 fetch | src/pages/Tenants/index.tsx |
| `truth-assembly` | No alignment record. | — (0 api / 0 query) | —  | **STUB** · unbound | 0 unavailable · 0 todo · 0 fetch | src/pages/TruthAssembly/index.tsx |
| `truth-decision-readiness` | No alignment record. | — (0 api / 0 query) | —  | **STUB** · unbound | 0 unavailable · 0 todo · 0 fetch | src/pages/TruthDecisionReadiness/index.tsx |
| `users` *legacy* | Page reads through the centralized KCPG API client; verify route provenance and payload semantics. | getUsers (1 api / 0 query) | —  | **DUPLICATE** · backend-bound | 2 unavailable · 0 todo · 0 fetch | src/pages/Users/index.tsx |
| `workspaces` *legacy* | Workspace creation now dispatches through governed KCPG; session switching remains a client/session binding operation. | getWorkspaces, switchWorkspace (4 api / 1 query) | workspace.create governed: workspace.create | **DUPLICATE** · backend-bound | 3 unavailable · 0 todo · 0 fetch | src/pages/Workspaces/index.tsx |
| `ai-control-plane` | No alignment record. | — (1 api / 0 query) | —  | **PARTIAL** · unbound | 0 unavailable · 0 todo · 0 fetch | src/pages/AIControlPlane/index.tsx |
| `ai-fabric` | AI Fabric can create workspace-scoped profiles through governed KCPG; agent/model/tool/run administration remains unavailable without authoritative resource contracts. | getAIProfiles, getWorkforceExecutionStatus, getCommandCenterReadModel (3 api / 0 query) | ai_profile.create governed: ai_profile.create | **PARTIAL** · backend-bound | 5 unavailable · 0 todo · 0 fetch | src/pages/AIFabric/index.tsx |
| `aichat` | Page reads through the centralized KCPG API client; verify route provenance and payload semantics. | aiChat (2 api / 0 query) | — governed: ai.chat | **REAL** · backend-bound | 6 unavailable · 0 todo · 0 fetch | src/pages/AIChat/index.tsx |
| `aiengine` *legacy* | Page reads through the centralized KCPG API client; verify route provenance and payload semantics. | aiChat, getAIConfig (2 api / 1 query) | — governed: ai.chat | **DUPLICATE** · backend-bound | 1 unavailable · 0 todo · 0 fetch | src/pages/AIEngine/index.tsx |
| `aiprofiles` *legacy* | AI profile creation now dispatches through governed KCPG command ai_profile.create. | getAIProfiles (1 api / 0 query) | ai_profile.create governed: ai_profile.create | **DUPLICATE** · backend-bound | 0 unavailable · 0 todo · 0 fetch | src/pages/AIProfiles/index.tsx |
| `brain` | Observational surface is backend-bound. Warmup/cache-prune controls are intentionally unavailable because no live backend contract is registered. | getOrganismMind (3 api / 3 query) | —  | **PARTIAL** · backend-bound | 12 unavailable · 0 todo · 0 fetch | src/pages/AIBrain/index.tsx |
| `community` | Proposal votes dispatch through the registered governed KCPG council.vote command; proposal creation remains unavailable without a create contract. | getCouncilHistory, getCouncilStats (3 api / 1 query) | council.vote governed: council.vote | **PARTIAL** · backend-bound | 1 unavailable · 0 todo · 0 fetch | src/pages/CommunityCouncil/index.tsx |
| `condition` | Adds a workspace-authorized, read-only sample-event evaluation using the backend condition evaluator; it never runs actions or changes experiments. | evaluateConditionProbe, getConditionBaselines, getConditionDecisions, getConditionExperiments, getConditionHealth (5 api / 0 query) | —  | **REAL** · backend-bound | 5 unavailable · 0 todo · 0 fetch | src/pages/ConditionEngine/index.tsx |
| `council` | Page reads through the centralized KCPG API client; verify route provenance and payload semantics. | getCouncilHistory, getCouncilMembers, getCouncilStats (8 api / 4 query) | —  | **REAL** · backend-bound | 5 unavailable · 0 todo · 0 fetch | src/pages/Council/index.tsx |
| `director` | Page reads through the centralized KCPG API client; verify route provenance and payload semantics. | getDirectorBriefing, getDirectorStatus, getDirectorTasks (36 api / 9 query) | — governed: director.collaboration.read, director.engineering_awareness.read, ai.chat, director.mission.stage, director.strategic_plan.create | **REAL** · backend-bound | 128 unavailable · 0 todo · 0 fetch | src/pages/Director/index.tsx |
| `fleet-intelligence` | No alignment record. | — (3 api / 0 query) | —  | **PARTIAL** · unbound | 2 unavailable · 0 todo · 0 fetch | src/pages/FleetIntelligence/index.tsx |
| `intelligence-learning-operations` | No alignment record. | — (1 api / 0 query) | —  | **PARTIAL** · unbound | 16 unavailable · 0 todo · 0 fetch | src/pages/IntelligenceLearningOperations/index.tsx |
| `knowledge` | Knowledge indexing now dispatches through governed KCPG. | getKnowledge (1 api / 1 query) | knowledge.create governed: knowledge.create | **REAL** · backend-bound | 6 unavailable · 0 todo · 0 fetch | src/pages/KnowledgeBase/index.tsx |
| `metaengine` | Meta diagnosis and healing now dispatch through governed KCPG commands. | getMetaEngines, getMetaIncidents, getMetaStatus (9 api / 9 query) | meta.diagnose, meta.heal governed: meta.heal, meta.diagnose | **REAL** · backend-bound | 11 unavailable · 0 todo · 0 fetch | src/pages/MetaEngine/index.tsx |
| `rules` | Rule creation and enable/disable updates use governed KCPG commands with admin authority, explicit confirmation, idempotency and transaction verification. | getBusinessAutomationRules (2 api / 1 query) | business_automation.rule.create, business_automation.rule.update governed: business_automation.rule.create, business_automation.rule.update | **REAL** · backend-bound | 0 unavailable · 0 todo · 0 fetch | src/pages/RuleBuilder/index.tsx |
| `tool-governance` | No alignment record. | — (0 api / 0 query) | —  | **STUB** · unbound | 0 unavailable · 0 todo · 0 fetch | src/pages/ToolGovernance/index.tsx |
| `workforce` *legacy* | Read-only AI Workforce control surface. Uses existing runtime/read-model contracts; no agent mutation or execution is exposed. | getWorkforceExecutionStatus, getAutonomousWorkforceBridgeStatus, getCommandCenterReadModel (3 api / 0 query) | —  | **DUPLICATE** · backend-bound | 4 unavailable · 0 todo · 0 fetch | src/pages/AIWorkforce/index.tsx |
| `workforce-operations` | No alignment record. | — (1 api / 0 query) | —  | **PARTIAL** · unbound | 5 unavailable · 0 todo · 0 fetch | src/pages/WorkforceOperations/index.tsx |
| `analytics` | Page reads through the centralized KCPG API client; verify route provenance and payload semantics. | getAnalyticsPerformance (1 api / 1 query) | —  | **REAL** · backend-bound | 1 unavailable · 0 todo · 0 fetch | src/pages/Analytics/index.tsx |
| `apianalytics` | Page reads through the centralized KCPG API client; verify route provenance and payload semantics. | getAnalyticsPerformance, getMetrics (2 api / 2 query) | —  | **REAL** · backend-bound | 1 unavailable · 0 todo · 0 fetch | src/pages/ApiAnalytics/index.tsx |
| `competitors` | Page reads through the centralized KCPG API client; verify route provenance and payload semantics. | getCompetitorGaps, getCompetitorOpportunities, getCompetitorsList (4 api / 1 query) | —  | **REAL** · backend-bound | 1 unavailable · 0 todo · 0 fetch | src/pages/Competitors/index.tsx |
| `customer-activity` | No alignment record. | — (0 api / 0 query) | —  | **STUB** · unbound | 14 unavailable · 0 todo · 0 fetch | src/pages/CustomerCapability/index.tsx |
| `customer-support` | No alignment record. | — (0 api / 0 query) | —  | **STUB** · unbound | 14 unavailable · 0 todo · 0 fetch | src/pages/CustomerCapability/index.tsx |
| `customer-workflow-preview` | No alignment record. | — (0 api / 0 query) | —  | **STUB** · unbound | 14 unavailable · 0 todo · 0 fetch | src/pages/CustomerCapability/index.tsx |
| `email-triage` | No alignment record. | — (8 api / 0 query) | —  | **PARTIAL** · unbound | 1 unavailable · 0 todo · 0 fetch | src/pages/EmailTriage/index.tsx |
| `execution` | No alignment record. | — (3 api / 0 query) | —  | **PARTIAL** · unbound | 11 unavailable · 0 todo · 0 fetch | src/pages/Execution/index.tsx |
| `execution-detail` *legacy* | No alignment record. | — (2 api / 0 query) | —  | **DUPLICATE** · unbound | 2 unavailable · 0 todo · 0 fetch | src/pages/ExecutionDetail/index.tsx |
| `execution-evidence` *legacy* | No alignment record. | — (2 api / 0 query) | —  | **DUPLICATE** · unbound | 1 unavailable · 0 todo · 0 fetch | src/pages/ExecutionEvidence/index.tsx |
| `execution-ledger` *legacy* | No alignment record. | — (1 api / 0 query) | —  | **DUPLICATE** · unbound | 3 unavailable · 0 todo · 0 fetch | src/pages/ExecutionLedger/index.tsx |
| `execution-operations` *legacy* | No alignment record. | — (1 api / 0 query) | —  | **DUPLICATE** · unbound | 9 unavailable · 0 todo · 0 fetch | src/pages/ExecutionOperations/index.tsx |
| `guardian` | Reads are backend-bound; one or more UI mutations still use named API mutations and should converge on KCPG/Action Kernel governance. | addGuardianBlocklistIp, getGuardianBlocklist, getGuardianIssues, getGuardianStatus, getRecentLogs, removeGuardianBlocklistIp, scanGuardian, setLockdownMode, triggerSecurityScan (7 api / 4 query) | guardian.blocklist.add, guardian.blocklist.remove, guardian.scan, guardian.lockdown, guardian.security_scan governed: guardian.lockdown, guardian.security_scan, guardian.blocklist.add, guardian.blocklist.remove, guardian.scan | **REAL** · backend-bound | 0 unavailable · 0 todo · 0 fetch | src/pages/Guardian/index.tsx |
| `incident` *legacy* | Incident neutralization now dispatches through the governed KCPG guardian.incident.neutralize command; diagnosis remains observational. | getGuardianIssues, getMetaIncidents, runMetaDiagnose (4 api / 1 query) | — governed: meta.diagnose, meta.incident.resolve | **DUPLICATE** · backend-bound | 4 unavailable · 0 todo · 0 fetch | src/pages/IncidentCenter/index.tsx |
| `livelogs` | Page reads through the centralized KCPG API client; verify route provenance and payload semantics. | getLogStats, getRecentLogs, getTracesRecent (4 api / 3 query) | —  | **REAL** · backend-bound | 1 unavailable · 0 todo · 0 fetch | src/pages/LiveLogs/index.tsx |
| `messenger` | Page reads through the centralized KCPG API client; verify route provenance and payload semantics. | getMessages (1 api / 0 query) | —  | **REAL** · backend-bound | 0 unavailable · 0 todo · 0 fetch | src/pages/Messenger/index.tsx |
| `mis` | Page reads through the centralized KCPG API client; verify route provenance and payload semantics. | getPlugins (1 api / 0 query) | —  | **REAL** · backend-bound | 0 unavailable · 0 todo · 0 fetch | src/pages/MISManager/index.tsx |
| `monitoring` *legacy* | Page reads through the centralized KCPG API client; verify route provenance and payload semantics. | getMonitoringStats (1 api / 1 query) | —  | **DUPLICATE** · backend-bound | 1 unavailable · 0 todo · 0 fetch | src/pages/Monitoring/index.tsx |
| `notifications` | Page reads through the centralized KCPG API client; verify route provenance and payload semantics. | getNotifications (1 api / 0 query) | —  | **REAL** · backend-bound | 0 unavailable · 0 todo · 0 fetch | src/pages/Notifications/index.tsx |
| `payload` | Deliberately local-only syntax inspector. It does not claim to read a backend event stream or verify backend schemas; Protobuf validation requires a schema-aware decoder. | — (0 api / 0 query) | —  | **STUB** · local-tool | 2 unavailable · 0 todo · 0 fetch | src/pages/PayloadInspector/index.tsx |
| `predictions` | Page reads through the centralized KCPG API client; verify route provenance and payload semantics. | getEngagementForecast, getOptimalPostingTimes, getPredictionConfidence (4 api / 4 query) | —  | **REAL** · backend-bound | 1 unavailable · 0 todo · 0 fetch | src/pages/Predictions/index.tsx |
| `prometheus` | Page reads through the centralized KCPG API client; verify route provenance and payload semantics. | getMetrics, request (3 api / 2 query) | —  | **REAL** · backend-bound | 1 unavailable · 0 todo · 0 fetch | src/pages/PrometheusMetrics/index.tsx |
| `quality` | Page reads through the centralized KCPG API client; verify route provenance and payload semantics. | getQualityHistory, getQualityPosts (3 api / 1 query) | —  | **REAL** · backend-bound | 0 unavailable · 0 todo · 0 fetch | src/pages/ContentQuality/index.tsx |
| `reconciliation-desk` *legacy* | No alignment record. | — (4 api / 0 query) | — governed: outbox.item.reconcile | **DUPLICATE** · unbound | 5 unavailable · 0 todo · 0 fetch | src/pages/ReconciliationDesk/index.tsx |
| `reliability-operations` | No alignment record. | — (6 api / 0 query) | —  | **PARTIAL** · unbound | 7 unavailable · 0 todo · 0 fetch | src/pages/ReliabilityOperations/index.tsx |
| `scheduler` | Per-brand immediate post triggering is workspace-guarded by the backend. Schedule create/edit/pause/resume remain unavailable until complete governed contracts are exposed. | getSchedule (2 api / 1 query) | triggerBrandPost  | **PARTIAL** · backend-bound | 9 unavailable · 0 todo · 0 fetch | src/pages/Scheduler/index.tsx |
| `software-engineering` | No alignment record. | — (9 api / 0 query) | —  | **PARTIAL** · unbound | 23 unavailable · 0 todo · 0 fetch | src/pages/SoftwareEngineering/index.tsx |
| `tasks` | Pending Director tasks can be approved or rejected; completed tasks with structured criteria can be reconciled against fresh observer evidence through governed KCPG commands. Generic task enqueue remains unavailable. | getDirectorTasks (4 api / 1 query) | director.task.approve, director.task.reject, director.task.verify_outcome  | **PARTIAL** · backend-bound | 1 unavailable · 0 todo · 0 fetch | src/pages/Tasks/index.tsx |
| `traces` | Page reads through the centralized KCPG API client; verify route provenance and payload semantics. | getTracesRecent (1 api / 1 query) | —  | **REAL** · backend-bound | 0 unavailable · 0 todo · 0 fetch | src/pages/Traces/index.tsx |
| `workflowruns` | Canonical run projection; explicitly identified pending durable jobs can be cancelled through the workspace-scoped KCPG command. Other run states remain observational. | getWorkflowHistory (3 api / 2 query) | workflow.job.cancel governed: workflow.job.cancel | **REAL** · backend-bound | 3 unavailable · 0 todo · 0 fetch | src/pages/WorkflowRuns/index.tsx |
| `architecture` | Uses the command-center authoritative aggregate. | getCommandCenterSituation (1 api / 0 query) | —  | **REAL** · authoritative | 0 unavailable · 0 todo · 0 fetch | src/pages/SystemArchitecture/index.tsx |
| `brands` | Brand creation now dispatches through governed KCPG. | getBrands (1 api / 1 query) | brand.create governed: brand.create | **REAL** · backend-bound | 1 unavailable · 0 todo · 0 fetch | src/pages/Brands/index.tsx |
| `circulation` | Circulation check/heal now dispatch through governed KCPG commands. | getCirculationBlockages, getCirculationHistory, getCirculationSnapshot (3 api / 0 query) | circulation.check, circulation.heal governed: circulation.heal, circulation.check | **REAL** · backend-bound | 0 unavailable · 0 todo · 0 fetch | src/pages/Circulation/index.tsx |
| `connector-fabric` | No alignment record. | — (5 api / 0 query) | —  | **PARTIAL** · unbound | 2 unavailable · 0 todo · 0 fetch | src/pages/ConnectorFabric/index.tsx |
| `content` | Candidate staging and candidate-to-draft creation use governed KCPG commands. Creating a draft never publishes; live dispatch remains a separate governed workflow. | getBotStatus, getContentCandidates, getContentQueue (3 api / 0 query) | content.candidate.stage, posts.create_draft governed: content.candidate.stage, posts.create_draft | **REAL** · backend-bound | 1 unavailable · 0 todo · 0 fetch | src/pages/ContentEngine/index.tsx |
| `dataflow` | Page reads through the centralized KCPG API client; verify route provenance and payload semantics. | getOrganismBody (1 api / 1 query) | —  | **REAL** · backend-bound | 2 unavailable · 0 todo · 0 fetch | src/pages/DataFlowVisualizer/index.tsx |
| `deployment-topology` | No alignment record. | — (2 api / 0 query) | —  | **PARTIAL** · unbound | 1 unavailable · 0 todo · 0 fetch | src/pages/DeploymentTopology/index.tsx |
| `dreams` | Dream insight application now dispatches through governed KCPG. | getDreamInsights, getDreamLearningCurve, getDreamPatterns, getDreamsStatus, getOrganismSleep (6 api / 1 query) | dreams.insight.apply governed: dreams.insight.apply | **REAL** · backend-bound | 0 unavailable · 0 todo · 0 fetch | src/pages/Dreams/index.tsx |
| `email` | Page reads through the centralized KCPG API client; verify route provenance and payload semantics. | getMessages (3 api / 1 query) | —  | **REAL** · backend-bound | 0 unavailable · 0 todo · 0 fetch | src/pages/EmailService/index.tsx |
| `events` | Page reads through the centralized KCPG API client; verify route provenance and payload semantics. | getEvents (2 api / 1 query) | —  | **REAL** · backend-bound | 1 unavailable · 0 todo · 0 fetch | src/pages/EventDashboard/index.tsx |
| `github` | Repository inventory remains read-only; the page can launch a governed Guardian scan against connected repositories. Repository mutations, webhook setup and manual sync await dedicated connector commands. | getRepos (6 api / 1 query) | guardian.scan governed: guardian.scan | **REAL** · backend-bound | 13 unavailable · 0 todo · 0 fetch | src/pages/GitHubConnector/index.tsx |
| `heartbeat` | Page reads through the centralized KCPG API client; verify route provenance and payload semantics. | getHeartbeatHistory, getHeartbeatServices, getHeartbeatStatus, getOrganismVitals (4 api / 0 query) | —  | **REAL** · backend-bound | 0 unavailable · 0 todo · 0 fetch | src/pages/Heartbeat/index.tsx |
| `integrations` | Page reads through the centralized KCPG API client; verify route provenance and payload semantics. | getIntegrations, getPlugins (6 api / 3 query) | —  | **REAL** · backend-bound | 2 unavailable · 0 todo · 0 fetch | src/pages/Integrations/index.tsx |
| `marketplace` | Page reads through the centralized KCPG API client; verify route provenance and payload semantics. | getPlugins (1 api / 0 query) | —  | **REAL** · backend-bound | 0 unavailable · 0 todo · 0 fetch | src/pages/Marketplace/index.tsx |
| `master-architecture` | No alignment record. | — (0 api / 0 query) | —  | **STUB** · unbound | 1 unavailable · 0 todo · 0 fetch | src/pages/MasterArchitecture/index.tsx |
| `pdf` | Page reads through the centralized KCPG API client; verify route provenance and payload semantics. | getPlugins (3 api / 1 query) | —  | **REAL** · backend-bound | 0 unavailable · 0 todo · 0 fetch | src/pages/PDFMerger/index.tsx |
| `posts` | Draft creation, deletion and failed-post retry use governed KCPG commands; live publication remains a separate Action Kernel workflow. | getBrands, getPosts, getPostsPerformance (4 api / 2 query) | posts.create_draft, posts.delete, posts.retry governed: posts.delete, posts.retry, posts.create_draft | **REAL** · backend-bound | 4 unavailable · 0 todo · 0 fetch | src/pages/Posts/index.tsx |
| `pulse` | Pulse threshold mutation now dispatches through governed KCPG. | getPulseAlerts, getPulseStagnated, getPulseStatus, getPulseTables (5 api / 0 query) | pulse.thresholds.update governed: pulse.thresholds.update | **REAL** · backend-bound | 2 unavailable · 0 todo · 0 fetch | src/pages/Pulse/index.tsx |
| `reflexes` | Reads are backend-bound; one or more UI mutations still use named API mutations and should converge on KCPG/Action Kernel governance. | getGuardianIssues, getGuardianStatus, getOrganismHands, getReflexTriggers, setLockdownMode (4 api / 0 query) | autonomy.mode.set governed: autonomy.mode.set | **REAL** · backend-bound | 0 unavailable · 0 todo · 0 fetch | src/pages/Reflexes/index.tsx |
| `resource-catalog` | Read-only resource inventory projection. Runtime records remain authoritative-backend observations; contract vocabulary does not imply live existence. | getProviderCatalog, getConnectorFabricReadModel, getCapabilities, getWorkspaces (4 api / 0 query) | —  | **REAL** · backend-bound | 1 unavailable · 0 todo · 0 fetch | src/pages/ResourceCatalog/index.tsx |
| `servicedetail` | Page reads through the centralized KCPG API client; verify route provenance and payload semantics. | getServices (1 api / 0 query) | —  | **REAL** · backend-bound | 0 unavailable · 0 todo · 0 fetch | src/pages/ServiceDetail/index.tsx |
| `social` | Social account creation and health checks now dispatch through governed KCPG. | getSocialAccounts, getTwitterProviderStatus (2 api / 0 query) | social_account.create, social_account.health_check governed: social_account.create, social_account.health_check | **REAL** · backend-bound | 1 unavailable · 0 todo · 0 fetch | src/pages/SocialAccounts/index.tsx |
| `workflows` | Workspace-scoped scheduler status projection. Legacy global run/pause actions are disabled; per-brand execution remains on Scheduler through governed commands. | getWorkflows (1 api / 1 query) | —  | **REAL** · backend-bound | 2 unavailable · 0 todo · 0 fetch | src/pages/Workflows/index.tsx |

## Capability-to-UI map

| Backend method / command | Routes |
| --- | --- |
| `addGuardianBlocklistIp` | guardian |
| `aiChat` | aiengine, aichat |
| `ai_profile.create` | ai-fabric, aiprofiles |
| `api_key.generate` | apimanager |
| `api_key.revoke` | apimanager |
| `autonomy.circuit_breaker.reset` | autonomous |
| `autonomy.mode.set` | reflexes, autonomous |
| `brand.create` | brands |
| `business_automation.rule.create` | rules |
| `business_automation.rule.update` | rules |
| `circulation.check` | circulation |
| `circulation.heal` | circulation |
| `content.candidate.stage` | content |
| `council.vote` | community |
| `director.task.approve` | tasks |
| `director.task.reject` | tasks |
| `director.task.verify_outcome` | tasks |
| `dreams.insight.apply` | dreams |
| `evaluateConditionProbe` | condition |
| `example` | settings |
| `getAIConfig` | aiengine |
| `getAIProfiles` | ai-fabric, aiprofiles |
| `getAlerts` | security |
| `getAnalyticsPerformance` | analytics, apianalytics |
| `getAuditLogs` | audit |
| `getAutonomousLoop` | autonomous |
| `getAutonomousWorkforceBridgeStatus` | workforce |
| `getAutonomyStatus` | autonomous |
| `getBotStatus` | content |
| `getBrands` | posts, brands |
| `getBusinessAutomationRules` | rules |
| `getCapabilities` | resource-catalog |
| `getCircuitBreakers` | autonomous |
| `getCirculationBlockages` | circulation |
| `getCirculationHistory` | circulation |
| `getCirculationSnapshot` | circulation |
| `getCommandCenterReadModel` | ai-fabric, workforce |
| `getCommandCenterSituation` | dashboard, architecture |
| `getCompetitorGaps` | competitors |
| `getCompetitorOpportunities` | competitors |
| `getCompetitorsList` | competitors |
| `getConditionBaselines` | condition |
| `getConditionDecisions` | condition |
| `getConditionExperiments` | condition |
| `getConditionHealth` | condition |
| `getConnectorFabricReadModel` | resource-catalog |
| `getContentCandidates` | content |
| `getContentQueue` | content |
| `getCouncilHistory` | council, community |
| `getCouncilMembers` | council |
| `getCouncilStats` | council, community |
| `getDashboardLive` | dashboard |
| `getDeepHealth` | security |
| `getDirectorBriefing` | director |
| `getDirectorStatus` | director |
| `getDirectorTasks` | director, tasks |
| `getDreamInsights` | dreams |
| `getDreamLearningCurve` | dreams |
| `getDreamPatterns` | dreams |
| `getDreamsStatus` | dreams |
| `getEngagementForecast` | predictions |
| `getEvents` | events |
| `getFeatures` | features |
| `getGatewayObservability` | dashboard |
| `getGatewaySlo` | dashboard |
| `getGuardianBlocklist` | guardian |
| `getGuardianIssues` | reflexes, incident, guardian |
| `getGuardianStatus` | reflexes, guardian |
| `getHeartbeatHistory` | heartbeat |
| `getHeartbeatServices` | heartbeat |
| `getHeartbeatStatus` | heartbeat |
| `getIntegrations` | integrations |
| `getKeys` | security, apimanager |
| `getKnowledge` | knowledge |
| `getLearnedPatterns` | autonomous |
| `getLogStats` | livelogs |
| `getMessages` | messenger, email |
| `getMetaEngines` | metaengine |
| `getMetaIncidents` | metaengine, incident |
| `getMetaStatus` | metaengine |
| `getMetrics` | prometheus, apianalytics |
| `getMonitoringStats` | monitoring |
| `getNotifications` | notifications |
| `getOptimalPostingTimes` | predictions |
| `getOrganismBody` | dataflow |
| `getOrganismHands` | reflexes, switch |
| `getOrganismMind` | brain |
| `getOrganismSleep` | dreams |
| `getOrganismVitals` | heartbeat |
| `getPlugins` | integrations, pdf, marketplace, mis |
| `getPosts` | posts |
| `getPostsPerformance` | posts |
| `getPredictionConfidence` | predictions |
| `getProviderCatalog` | resource-catalog |
| `getPulseAlerts` | pulse |
| `getPulseStagnated` | pulse |
| `getPulseStatus` | pulse |
| `getPulseTables` | pulse |
| `getQualityHistory` | quality |
| `getQualityPosts` | quality |
| `getRateLimits` | security |
| `getRecentLogs` | guardian, livelogs |
| `getReflexTriggers` | reflexes |
| `getRepos` | github |
| `getSchedule` | scheduler |
| `getServices` | servicedetail |
| `getSocialAccounts` | social |
| `getSystemHealth` | security |
| `getTenants` | tenants |
| `getTracesRecent` | livelogs, traces |
| `getTwitterProviderStatus` | social |
| `getUsers` | users |
| `getWorkflowHistory` | workflowruns |
| `getWorkflows` | workflows |
| `getWorkforceExecutionStatus` | ai-fabric, workforce |
| `getWorkspaces` | resource-catalog, workspaces |
| `guardian.blocklist.add` | guardian |
| `guardian.blocklist.remove` | guardian |
| `guardian.lockdown` | guardian |
| `guardian.scan` | guardian, github |
| `guardian.security_scan` | guardian |
| `knowledge.create` | knowledge |
| `meta.diagnose` | metaengine |
| `meta.heal` | metaengine |
| `posts.create_draft` | posts, content |
| `posts.delete` | posts |
| `posts.retry` | posts |
| `pulse.thresholds.update` | pulse |
| `removeGuardianBlocklistIp` | guardian |
| `request` | prometheus |
| `resetCircuitBreaker` | autonomous |
| `runMetaDiagnose` | incident |
| `scanGuardian` | guardian |
| `setAutonomyMode` | autonomous |
| `setLockdownMode` | reflexes, guardian |
| `social_account.create` | social |
| `social_account.health_check` | social |
| `switchWorkspace` | workspaces |
| `triggerBrandPost` | scheduler |
| `triggerSecurityScan` | guardian |
| `workflow.job.cancel` | workflowruns |
| `workspace.create` | workspaces |
