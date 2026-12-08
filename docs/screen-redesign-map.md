# KDO Screen Redesign Map

Status: planned redesign map. It covers every registered route and every module named in the brief. It does not claim that the redesign is complete.

Legend: **Class** is the forensic inventory classification (`REAL`, `PARTIAL`, `STUB`, `DUPLICATE`) or `—` for a post-audit route. **Decision** is `KEEP`, `REBUILD`, `CONSOLIDATE` or `HOLD`. `cmd:` marks a governed command, not a direct API mutation.

## Command plane (16 routes)

| Route | Label | Class | Decision | Contract evidence | Redesign intent |
| --- | --- | --- | --- | --- | --- |
| `application-coverage` | Unified Application Coverage | STUB | REBUILD | No alignment record | Keep as a clearly labelled local tool. Do not imply backend persistence or authority. |
| `command-intake` | Command Intake | REAL | KEEP | getControlCommands | Keep the route, verify the backend contract and refine the evidence hierarchy. Do not add mutations without a governed command. |
| `system-command-center` | System Command Center | PARTIAL | REBUILD | No alignment record | System Command Center. Keep the authoritative command surface. Prioritise exceptions, authority and the next governed action. |
| `system-situation` | System Situation | PARTIAL | REBUILD | No alignment record | System Situation. Keep the authoritative situation aggregate. Show source-level freshness and explicit unknown/unavailable states. |
| `control-plane-convergence` | Control Plane Convergence | STUB | REBUILD | No alignment record | Control Plane Convergence. Keep the authoritative convergence view. Show drift, evidence and unresolved items; no inferred completion. |
| `operational-command-surface` | Operational Command Surface | PARTIAL | REBUILD | No alignment record | Operational Command Surface. Show the governed command path and live advertisement. Preview never dispatches. |
| `dashboard` | Mission Control | REAL | KEEP | getCommandCenterSituation, getDashboardLive, getGatewayObservability, getGatewaySlo | Overview + Mission Control. Keep the authoritative aggregate. Lead with organism pulse, mission activity, critical exceptions and evidence-backed outcomes. Refine command-deck hierarchy and mobile stacking; never render fake telemetry. |
| `capabilities` | Capabilities | PARTIAL | REBUILD | No alignment record | Keep the route, verify the backend contract and refine the evidence hierarchy. Do not add mutations without a governed command. |
| `platform-integration` | Platform Integration Map | STUB | REBUILD | No alignment record | Keep the route, verify the backend contract and refine the evidence hierarchy. Do not add mutations without a governed command. |
| `capability-test-lab` | Capability Test Lab | PARTIAL | REBUILD | No alignment record | Keep the route, verify the backend contract and refine the evidence hierarchy. Do not add mutations without a governed command. |
| `failure-recovery-lab` | Failure & Recovery Lab *(legacy)* | DUPLICATE | CONSOLIDATE | No alignment record | Legacy surface. Consolidate into the canonical module; keep only if it owns a unique governed action. |
| `business-activation` | Business Activation | PARTIAL | REBUILD | No alignment record | Keep the route, verify the backend contract and refine the evidence hierarchy. Do not add mutations without a governed command. |
| `business-operating-control` | Business Operating Control | PARTIAL | REBUILD | No alignment record | Keep the route, verify the backend contract and refine the evidence hierarchy. Do not add mutations without a governed command. |
| `sector-platform` | Sector Platform | PARTIAL | REBUILD | No alignment record | Keep the route, verify the backend contract and refine the evidence hierarchy. Do not add mutations without a governed command. |
| `backend-integrity-operations` | Backend Integrity | PARTIAL | REBUILD | No alignment record | Keep the route, verify the backend contract and refine the evidence hierarchy. Do not add mutations without a governed command. |
| `platform-certification` | Platform Certification | PARTIAL | REBUILD | No alignment record | Keep the route, verify the backend contract and refine the evidence hierarchy. Do not add mutations without a governed command. |

## Intelligence plane (19 routes)

| Route | Label | Class | Decision | Contract evidence | Redesign intent |
| --- | --- | --- | --- | --- | --- |
| `ai-fabric` | AI Fabric | PARTIAL | REBUILD | getAIProfiles, getWorkforceExecutionStatus, getCommandCenterReadModel, cmd:ai_profile.create | AI Fabric. Show profiles, agent/model/tool inventory and runtime projection. Governed profile creation only; no agent administration without contracts. |
| `ai-control-plane` | AI Control Plane | PARTIAL | REBUILD | No alignment record | Keep the route, verify the backend contract and refine the evidence hierarchy. Do not add mutations without a governed command. |
| `tool-governance` | Tool Governance | STUB | REBUILD | No alignment record | Keep the route, verify the backend contract and refine the evidence hierarchy. Do not add mutations without a governed command. |
| `organism-intelligence` | Organism Intelligence | REAL | KEEP | getDirectorStatus, getAIControlPlaneSnapshot, getDirectorOodaState, getContentQueue, getMetaStatus, getConditionHealth, getGuardianStatus, getCouncilStats, getWorkforceExecutionStatus, getAIProfiles, getConnectorFabricReadModel | Keep the route, verify the backend contract and refine the evidence hierarchy. Do not add mutations without a governed command. |
| `brain` | AI Brain | PARTIAL | REBUILD | getOrganismMind | AI Brain. Show cognition, model inventory and runtime projection with provenance. Unavailable warmup/cache controls remain unavailable. |
| `council` | Council | REAL | KEEP | getCouncilHistory, getCouncilMembers, getCouncilStats | Council. Show membership, proposals, votes and decision history. Governed vote; proposal creation awaits a contract. |
| `director` | Director | REAL | KEEP | getDirectorBriefing, getDirectorStatus, getDirectorTasks | Director. Show briefing, mission context, tasks and governed decisions. Shared mission projection; transcript UNAVAILABLE until the read contract exists. |
| `workforce` | AI Workforce *(legacy)* | DUPLICATE | CONSOLIDATE | getWorkforceExecutionStatus, getAutonomousWorkforceBridgeStatus, getCommandCenterReadModel | AI Workforce. Legacy read-only roster. Consolidate into Workforce Operations / AI Fabric; no agent mutation. |
| `workforce-operations` | Workforce Operations | PARTIAL | REBUILD | No alignment record | Workforce Operations. Show plans, decisions, delegations and runtime records only when authoritative. No takeover or budget mutation without a contract. |
| `intelligence-learning-operations` | Intelligence & Learning | PARTIAL | REBUILD | No alignment record | Intelligence & Learning. Read-only knowledge, learning, experiments and memory inspection. Show provenance and freshness; no mutation authority. |
| `metaengine` | Meta Engine | REAL | KEEP | getMetaEngines, getMetaIncidents, getMetaStatus, cmd:meta.diagnose, cmd:meta.heal | Meta Engine. Show diagnosis, incidents and recovery with governed diagnose/heal actions. Incidents remain observational. |
| `condition` | Condition Engine | REAL | KEEP | evaluateConditionProbe, getConditionBaselines, getConditionDecisions, getConditionExperiments, getConditionHealth | Condition Engine. Show baselines, experiments, decisions and health. Read-only probe; no action execution. |
| `aiengine` | AI Center *(legacy)* | DUPLICATE | CONSOLIDATE | aiChat, getAIConfig | Legacy surface. Consolidate into the canonical module; keep only if it owns a unique governed action. |
| `aichat` | Intelligence Nexus | REAL | KEEP | aiChat | Keep the route, verify the backend contract and refine the evidence hierarchy. Do not add mutations without a governed command. |
| `aiprofiles` | AI Profiles *(legacy)* | DUPLICATE | CONSOLIDATE | getAIProfiles, cmd:ai_profile.create | Legacy surface. Consolidate into the canonical module; keep only if it owns a unique governed action. |
| `fleet-intelligence` | Fleet Intelligence | PARTIAL | REBUILD | No alignment record | Keep the route, verify the backend contract and refine the evidence hierarchy. Do not add mutations without a governed command. |
| `knowledge` | Knowledge Base | REAL | KEEP | getKnowledge, cmd:knowledge.create | Knowledge Base. Show knowledge records and governed indexing. No silent promotion. |
| `rules` | Rules and Automation | REAL | KEEP | getBusinessAutomationRules, cmd:business_automation.rule.create, cmd:business_automation.rule.update | Rules and Automation. Show rules and governed create/update actions with explicit confirmation. |
| `community` | Community | PARTIAL | REBUILD | getCouncilHistory, getCouncilStats, cmd:council.vote | Community. Show Council history/stats and governed votes; proposal creation awaits a contract. |

## Organism plane (23 routes)

| Route | Label | Class | Decision | Contract evidence | Redesign intent |
| --- | --- | --- | --- | --- | --- |
| `connector-fabric` | Connector Fabric | PARTIAL | REBUILD | No alignment record | Connector Fabric. Show connector inventory, capability and evidence coverage. No mutation without a governed connector contract. |
| `resource-catalog` | Resource Catalog | REAL | KEEP | getProviderCatalog, getConnectorFabricReadModel, getCapabilities, getWorkspaces | Resource Catalog. Read-only inventory. Contract vocabulary does not imply live existence. |
| `master-architecture` | Master Architecture | STUB | REBUILD | No alignment record | Keep the authoritative projection. Preserve explicit loading, empty, unavailable and provenance states; refine hierarchy and responsive density. |
| `architecture` | Organism Map | REAL | KEEP | getCommandCenterSituation | Organism Map. Keep the authoritative aggregate. Show dependencies and live state only when supplied; label static topology. |
| `deployment-topology` | Deployment Topology | PARTIAL | REBUILD | No alignment record | Deployment Topology. Show topology only when supplied by an authoritative source; static architecture must be labelled. |
| `circulation` | DFMO / Circulation | REAL | KEEP | getCirculationBlockages, getCirculationHistory, getCirculationSnapshot, cmd:circulation.check, cmd:circulation.heal | DFMO / Circulation. Show blockages, history and governed check/heal actions. No inferred health. |
| `pulse` | Pulse | REAL | KEEP | getPulseAlerts, getPulseStagnated, getPulseStatus, getPulseTables, cmd:pulse.thresholds.update | Pulse. Show alerts, stagnation, thresholds and governed threshold updates. |
| `heartbeat` | Heartbeat | REAL | KEEP | getHeartbeatHistory, getHeartbeatServices, getHeartbeatStatus, getOrganismVitals | Heartbeat. Show services, history, vitals and explicit unavailable states. |
| `events` | Events | REAL | KEEP | getEvents | Events. Show the event stream with source, time, severity and provenance. No fabricated events. |
| `workflows` | Workflows | REAL | KEEP | getWorkflows | Workflows. Show workflow inventory and scheduler status. Legacy global run/pause actions remain disabled. |
| `posts` | Posts | REAL | KEEP | getBrands, getPosts, getPostsPerformance, cmd:posts.create_draft, cmd:posts.delete, cmd:posts.retry | Posts / Publishing. Show draft, scheduled, publishing, published and failed states with provider evidence. Governed draft/delete/retry only; no publish claim from a draft. |
| `dataflow` | System Data Flow | REAL | KEEP | getOrganismBody | System Data Flow. Show organism body and flow evidence only when authoritative. |
| `reflexes` | Reflexes | REAL | KEEP | getGuardianIssues, getGuardianStatus, getOrganismHands, getReflexTriggers, setLockdownMode, cmd:autonomy.mode.set | Reflexes. Show triggers, Guardian posture and governed autonomy mode changes. |
| `dreams` | Dreams | REAL | KEEP | getDreamInsights, getDreamLearningCurve, getDreamPatterns, getDreamsStatus, getOrganismSleep, cmd:dreams.insight.apply | Dreams. Show insights, patterns and learning curve with provenance; governed insight application only. |
| `brands` | Brands | REAL | KEEP | getBrands, cmd:brand.create | Brands. Keep inventory and governed create. Show ownership, connected accounts, content volume and last observed activity only when supplied. No deletion or silent promotion. |
| `integrations` | Plugins / Integrations | REAL | KEEP | getIntegrations, getPlugins | Integrations. Show connection inventory, capability, last check and evidence. No mutation without a governed connector contract. |
| `social` | Social Accounts | REAL | KEEP | getSocialAccounts, getTwitterProviderStatus, cmd:social_account.create, cmd:social_account.health_check | Social Accounts. Show connection state, provider health and last check. Configuration is not health. |
| `content` | Content Engine | REAL | KEEP | getBotStatus, getContentCandidates, getContentQueue, cmd:content.candidate.stage, cmd:posts.create_draft | Content Engine. Keep the candidate queue, staging and draft creation. Separate candidate, draft, scheduled, published and failed states. Live publish remains a separate Action Kernel workflow. |
| `github` | GitHub | REAL | KEEP | getRepos, cmd:guardian.scan | GitHub. Show repository inventory and governed Guardian scan. No repository mutation, webhook setup or sync without a contract. |
| `email` | Email Service | REAL | KEEP | getMessages | Email Service. Show messages with source and time; no fabricated inbox state. |
| `pdf` | PDF Tools | REAL | KEEP | getPlugins | PDF Tools. Show plugin capability; no fabricated document output. |
| `marketplace` | Marketplace | REAL | KEEP | getPlugins | Marketplace. Show plugin inventory; no installation without a governed contract. |
| `servicedetail` | Service Details | REAL | KEEP | getServices | Service Details. Show service evidence and state; no inferred health. |

## Operations plane (30 routes)

| Route | Label | Class | Decision | Contract evidence | Redesign intent |
| --- | --- | --- | --- | --- | --- |
| `execution-evidence` | Receipt Propagation *(legacy)* | DUPLICATE | CONSOLIDATE | No alignment record | Legacy surface. Consolidate into the canonical module; keep only if it owns a unique governed action. |
| `software-engineering` | AI Software Engineering | PARTIAL | REBUILD | No alignment record | AI Software Engineering. Preserve repository binding and workspace UX. Show objective, repository context, agent activity, diff/evidence and explicit PR/merge/deploy controls. No auto-start or merge bypass. |
| `execution-detail` | Execution Detail *(legacy)* | DUPLICATE | CONSOLIDATE | No alignment record | Legacy surface. Consolidate into the canonical module; keep only if it owns a unique governed action. |
| `execution-ledger` | Execution Ledger *(legacy)* | DUPLICATE | CONSOLIDATE | No alignment record | Legacy surface. Consolidate into the canonical module; keep only if it owns a unique governed action. |
| `reliability-operations` | Reliability & Operations | PARTIAL | REBUILD | No alignment record | Keep the route, verify the backend contract and refine the evidence hierarchy. Do not add mutations without a governed command. |
| `reconciliation-desk` | Reconciliation Desk *(legacy)* | DUPLICATE | CONSOLIDATE | No alignment record | Legacy surface. Consolidate into the canonical module; keep only if it owns a unique governed action. |
| `execution` | Execution | PARTIAL | REBUILD | No alignment record | Keep the route, verify the backend contract and refine the evidence hierarchy. Do not add mutations without a governed command. |
| `execution-operations` | Execution Operations *(legacy)* | DUPLICATE | CONSOLIDATE | No alignment record | Legacy surface. Consolidate into the canonical module; keep only if it owns a unique governed action. |
| `workflowruns` | Workflow Runs | REAL | KEEP | getWorkflowHistory, cmd:workflow.job.cancel | Workflow Runs. Show run state, history, failure semantics and governed cancellation. No optimistic completion. |
| `incident` | Incidents *(legacy)* | DUPLICATE | CONSOLIDATE | getGuardianIssues, getMetaIncidents, runMetaDiagnose | Incidents. Show Guardian/Meta evidence and governed neutralisation. Diagnosis remains observational. |
| `guardian` | Guardian | REAL | KEEP | addGuardianBlocklistIp, getGuardianBlocklist, getGuardianIssues, getGuardianStatus, getRecentLogs, removeGuardianBlocklistIp, scanGuardian, setLockdownMode, triggerSecurityScan, cmd:guardian.blocklist.add, cmd:guardian.blocklist.remove, cmd:guardian.scan, cmd:guardian.lockdown, cmd:guardian.security_scan | Guardian. Show security posture, issues, blocklist and scan evidence. Reads backend-bound; mutations governed. |
| `livelogs` | Live Logs / Traces | REAL | KEEP | getLogStats, getRecentLogs, getTracesRecent | Live Logs / Traces. Show logs, traces and stats with source and time. No decorative streaming. |
| `traces` | Traces | REAL | KEEP | getTracesRecent | Traces. Show recent traces with service, latency and error evidence. |
| `monitoring` | Monitoring *(legacy)* | DUPLICATE | CONSOLIDATE | getMonitoringStats | Monitoring. Show measured resource metrics. Missing samples are UNKNOWN. |
| `prometheus` | Prometheus | REAL | KEEP | getMetrics, request | Prometheus. Show metrics and queries with units, time range and source. |
| `predictions` | Predictions / Experiments | REAL | KEEP | getEngagementForecast, getOptimalPostingTimes, getPredictionConfidence | Predictions / Experiments. Show measured versus estimated series, confidence and sample size. Do not merge estimated and measured without a legend distinction. |
| `analytics` | Analytics | REAL | KEEP | getAnalyticsPerformance | Analytics. Read-only metrics with time range, units, confidence and unknown samples. No decorative charts. |
| `apianalytics` | API Analytics | REAL | KEEP | getAnalyticsPerformance, getMetrics | API Analytics. Show request volume, latency, error classes and source. Distinguish measured from estimated. |
| `tasks` | Tasks | PARTIAL | REBUILD | getDirectorTasks, cmd:director.task.approve, cmd:director.task.reject, cmd:director.task.verify_outcome | Tasks. Show Director tasks, evidence and governed approve/reject/verify actions. |
| `scheduler` | Scheduler | PARTIAL | REBUILD | getSchedule, cmd:triggerBrandPost | Scheduler. Keep read-only schedule inventory and the workspace-guarded immediate trigger. Show next run, last run, run state, retry/failure semantics and evidence. Do not enable create/edit/pause/resume until a complete governed contract exists. |
| `customer-support` | Customer Support & Escalations | STUB | REBUILD | No alignment record | Hold. Do not promote until an authoritative contract is registered; mark unavailable. |
| `customer-activity` | Customer Activity History | STUB | REBUILD | No alignment record | Customer Activity History. Show actor, action, time and evidence; no inferred activity. |
| `customer-workflow-preview` | Customer Workflow Preview Lab | STUB | REBUILD | No alignment record | Customer Workflow Preview Lab. Local-only preview. Never claim admission or execution. |
| `notifications` | Notifications | REAL | KEEP | getNotifications | Notifications. Show notification records with source and time. |
| `messenger` | Messenger | REAL | KEEP | getMessages | Messenger. Show message records with provenance; no fabricated conversation. |
| `competitors` | Competitors | REAL | KEEP | getCompetitorGaps, getCompetitorOpportunities, getCompetitorsList | Competitors. Show gaps, opportunities and competitor list with evidence. |
| `quality` | Content Quality | REAL | KEEP | getQualityHistory, getQualityPosts | Content Quality. Show quality evidence, review state and confidence. Missing samples are UNKNOWN, not zero. |
| `email-triage` | Personal Email Triage | PARTIAL | REBUILD | No alignment record | Keep the route, verify the backend contract and refine the evidence hierarchy. Do not add mutations without a governed command. |
| `payload` | Payload Inspector | STUB | REBUILD | No alignment record | Payload Inspector. Local-only syntax inspector. Do not claim backend schema validation. |
| `mis` | MIS Manager | REAL | KEEP | getPlugins | MIS Manager. Show plugin-backed records with provenance. |

## Governance plane (31 routes)

| Route | Label | Class | Decision | Contract evidence | Redesign intent |
| --- | --- | --- | --- | --- | --- |
| `knowledge-evidence-review` | Knowledge Evidence Review | PARTIAL | REBUILD | No alignment record | Keep the route, verify the backend contract and refine the evidence hierarchy. Do not add mutations without a governed command. |
| `platform-boundary` | Platform Boundary | STUB | REBUILD | No alignment record | Keep the authoritative projection. Preserve explicit loading, empty, unavailable and provenance states; refine hierarchy and responsive density. |
| `claim-provenance` | Claim Provenance | PARTIAL | REBUILD | No alignment record | Keep the authoritative projection. Preserve explicit loading, empty, unavailable and provenance states; refine hierarchy and responsive density. |
| `evidence-lineage` | Evidence Lineage | STUB | REBUILD | No alignment record | Keep the authoritative projection. Preserve explicit loading, empty, unavailable and provenance states; refine hierarchy and responsive density. |
| `truth-assembly` | Truth Assembly | STUB | REBUILD | No alignment record | Keep the authoritative projection. Preserve explicit loading, empty, unavailable and provenance states; refine hierarchy and responsive density. |
| `truth-decision-readiness` | Truth → Decision Readiness | STUB | REBUILD | No alignment record | Keep the authoritative projection. Preserve explicit loading, empty, unavailable and provenance states; refine hierarchy and responsive density. |
| `decision-context` | Operator Decision Context | STUB | REBUILD | No alignment record | Keep the authoritative projection. Preserve explicit loading, empty, unavailable and provenance states; refine hierarchy and responsive density. |
| `governance-handoff` | Governance Handoff | STUB | REBUILD | No alignment record | Keep the authoritative projection. Preserve explicit loading, empty, unavailable and provenance states; refine hierarchy and responsive density. |
| `governance-outcome` | Governance Outcome | STUB | REBUILD | No alignment record | Keep the authoritative projection. Preserve explicit loading, empty, unavailable and provenance states; refine hierarchy and responsive density. |
| `surface-authority` | Surface Authority | STUB | REBUILD | No alignment record | Keep the authoritative projection. Preserve explicit loading, empty, unavailable and provenance states; refine hierarchy and responsive density. |
| `governance-operations` | Governance Operations *(legacy)* | DUPLICATE | CONSOLIDATE | No alignment record | Governance Operations. Legacy duplicate. Consolidate into Approvals, Autonomy and Audit; do not keep a second governance state. |
| `approval-workbench` | Approval Workbench | PARTIAL | REBUILD | No alignment record | Approvals. Show risk, authority, provenance, requested action and evidence. Governed approve/reject with explicit confirmation and audit linkage. |
| `security-governance` | Security & Governance | PARTIAL | REBUILD | No alignment record | Security & Governance. Show policy, risk, authority, provenance and audit trail. Separate advisory posture from governed decisions. |
| `certification-operations` | Certification | PARTIAL | REBUILD | No alignment record | Keep the route, verify the backend contract and refine the evidence hierarchy. Do not add mutations without a governed command. |
| `promotion-operations` | Capability Promotion | PARTIAL | REBUILD | No alignment record | Keep the route, verify the backend contract and refine the evidence hierarchy. Do not add mutations without a governed command. |
| `final-platform-certification` | Final Platform Gate | PARTIAL | REBUILD | No alignment record | Keep the route, verify the backend contract and refine the evidence hierarchy. Do not add mutations without a governed command. |
| `autonomous` | Autonomy | REAL | KEEP | getAutonomousLoop, getAutonomyStatus, getCircuitBreakers, getLearnedPatterns, resetCircuitBreaker, setAutonomyMode, cmd:autonomy.circuit_breaker.reset, cmd:autonomy.mode.set | Autonomy. Show OODA phase, circuit breakers, learned patterns and mode. Explicit UNKNOWN phase; governed mode/circuit changes only. |
| `security` | Security *(legacy)* | DUPLICATE | CONSOLIDATE | getAlerts, getDeepHealth, getKeys, getRateLimits, getSystemHealth | Security. Show alerts, deep health, keys, rate limits and system health. Configuration is not health. |
| `audit` | Audit | REAL | KEEP | getAuditLogs | Audit. Read-only, append-only, workspace-scoped. Show actor, action, target, time, transaction and evidence. No client-side audit fabrication. |
| `settings` | Operator Settings | REAL | KEEP | getSystemHealth, switchWorkspace | Operator Settings. Split local display preferences from authoritative health/session reads. Do not claim server-side settings mutation. |
| `customer-settings` | Customer Settings | PARTIAL | REBUILD | No alignment record | Customer Settings. Local-only preferences. Label clearly; do not imply server-side persistence or authority. |
| `customer-organization` | Customer Account & Organization | STUB | REBUILD | No alignment record | Hold. Do not promote until an authoritative contract is registered; mark unavailable. |
| `customer-billing` | Customer Plans & Billing | STUB | REBUILD | No alignment record | Customer Plans & Billing. Show plan, entitlement and billing evidence only when authoritative; no fabricated costs. |
| `customer-team` | Customer Profile, Team & Roles | STUB | REBUILD | No alignment record | Hold. Do not promote until an authoritative contract is registered; mark unavailable. |
| `customer-privacy` | Customer Privacy & Data Requests | STUB | REBUILD | No alignment record | Hold. Do not promote until an authoritative contract is registered; mark unavailable. |
| `workspaces` | Workspaces *(legacy)* | DUPLICATE | CONSOLIDATE | getWorkspaces, switchWorkspace, cmd:workspace.create | Workspaces. Legacy duplicate. Consolidate into the shell workspace context. Switching is an authoritative session re-bind, not a local preference. |
| `users` | Users *(legacy)* | DUPLICATE | CONSOLIDATE | getUsers | Users. Read-only directory. No role mutation without a governed contract. |
| `tenants` | Tenants *(legacy)* | DUPLICATE | CONSOLIDATE | getTenants | Tenants. Read-only tenant inventory. Preserve tenant isolation. |
| `apimanager` | API Keys | REAL | KEEP | getKeys, cmd:api_key.generate, cmd:api_key.revoke | API Keys. Show key inventory and governed generate/revoke actions. Never display full secrets after creation. |
| `features` | Features | REAL | KEEP | getFeatures | Features. Show feature flags and state; no client-side authority. |
| `switch` | Universal Switch | REAL | KEEP | getOrganismHands | Universal Switch. Show organism hands and governed switch actions. |

## Modules without a dedicated route

These are explicitly part of the product brief but must not be presented as working routes.

| Module | Current evidence | Class | Decision | Redesign intent |
| --- | --- | --- | --- | --- |
| Campaigns | Only a `social_campaign_outcomes` source inside Director publishing operations. No campaign CRUD/launch/attribution contract. | UNAVAILABLE | REBUILD | Do not add a campaign screen until a workspace-scoped campaign contract exists. Show attribution only when supplied. |
| Memory | `intelligence-learning-operations` Knowledge & Memory panel reads `snapshot.memory`; renders `NOT EXPOSED` when absent. | PARTIAL / UNAVAILABLE | REBUILD | Keep read-only inspection. No write, promotion or silent consolidation. A dedicated memory contract is required before a first-class screen. |
| Health | Embedded in `security` (`getDeepHealth`, `getSystemHealth`) and `reliability-operations`. | PARTIAL | CONSOLIDATE | Consolidate under Reliability & Operations. No standalone health route and no configuration-as-readiness. |
| OODA | Director cognition tab and `autonomous` OODA visualizer. | PARTIAL | CONSOLIDATE | Keep embedded. Explicit UNKNOWN phase; no standalone route claim. |
| Swarm Runtime | Director Swarm operations tab plus `getWorkforceExecutionStatus`. | PARTIAL | CONSOLIDATE | Keep specialist orchestration under Director controls. Assessment does not admit or start execution. |
| Agent / workforce records | `workforce` (legacy), `workforce-operations`, `ai-fabric`. | PARTIAL / DUPLICATE | CONSOLIDATE | Read-only rosters and runtime projections. No agent, budget or takeover mutation without an authoritative contract. |

## Cross-cutting redesign rules

- Every operational surface uses the shared status language in `docs/kdo-design-system-spec.md`.
- Loading, empty, stale, unavailable, error and unknown are distinct visual states.
- Preview, admission, execution and verification are separate; advisory intelligence never looks admitted.
- Static architecture is labelled as static; live topology requires an authoritative source and provenance.
- Mobile is first-class: no horizontal overflow, no hidden critical action, readable identifiers and timestamps.
- No reference-product logos, assets, layouts or enterprise-only features are copied.
