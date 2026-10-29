# KDO Command Center — P15 Page Disposition Matrix

## Purpose

This matrix converts the P14 reality audit into an explicit disposition for every current `src/pages/*` directory. It is an organizational/certification artifact, not a claim that every page has been fully end-to-end tested against production services.

### Disposition meanings

- **KEEP** — useful operator/domain surface; retain as a first-class page or specialist view.
- **CONVERGE** — retain the domain capability, but make the canonical resource/plane the primary navigation and authority boundary.
- **REAL-BIND** — retain and prioritize authoritative backend contract/data verification before treating operational values as live truth.
- **DEPRECATE** — compatibility surface; keep temporarily for route/backward compatibility, but remove from primary navigation and stop adding independent behavior.
- **REMOVE** — no unique value or unsafe duplicate authority. None are recommended for immediate deletion in this pass.

## Enterprise disposition

| Page | Disposition | Target / rationale |
|---|---|---|
| AIBrain | CONVERGE | AI Fabric specialist view; no independent AI authority. |
| AIChat | KEEP | Operator interaction surface; governed backend command path. |
| AIEngine | REAL-BIND | Inference UI now derives selectable models from authoritative AI config; no synthetic model catalog. |
| AIFabric | KEEP | Canonical AI resource. |
| AIProfiles | CONVERGE | AI Fabric → Profiles/Agents view. |
| AIWorkforce | CONVERGE | AI Fabric → Workers view; execution remains backend-controlled. |
| APIManager | KEEP | Credential/API administration surface; privileged operations remain governed. |
| Analytics | REAL-BIND | Keep backend-derived analytics; no synthetic KPI fallback. |
| ApiAnalytics | CONVERGE | Reliability/observability specialist view. |
| AuditLogs | KEEP | Security/evidence operator surface. |
| Auth | KEEP | Identity/session entry boundary. |
| AutonomousLoop | CONVERGE | AI Fabric / Reliability specialist view; no second autonomy engine. |
| BackendIntegrityOperations | KEEP | Platform integrity/certification evidence. |
| Brands | REAL-BIND | Workspace-scoped business registry and governed mutations. |
| BusinessActivation | REAL-BIND | Keep staged workflow; authoritative readiness/evidence must gate completion. |
| Capabilities | KEEP | Canonical capability catalog. |
| CapabilityTestLab | KEEP | Certification/testing surface; never production execution authority. |
| CertificationOperations | CONVERGE | Platform Certification evidence/operator workflow. |
| Circulation | KEEP | Domain workflow surface; governed actions only. |
| CommunityCouncil | REAL-BIND | Preserve backend history; deduplicate server-projected proposals. |
| Competitors | REAL-BIND | Backend competitive telemetry only; charts must remain empty/unknown without scores. |
| ConditionEngine | REAL-BIND | Backend condition/decision evidence; no invented trends. |
| Execution | KEEP | Canonical execution resource: intent through reconciliation/evidence. |
| ExecutionDetail | DEPRECATE | Compatibility detail route; primary execution experience is the canonical Execution resource. |
| ExecutionEvidence | DEPRECATE | Compatibility evidence route; evidence remains a section of canonical Execution. |
| ExecutionLedger | DEPRECATE | Compatibility ledger route; durable ledger remains backend authority, surfaced through Execution. |
| ExecutionOperations | DEPRECATE | Compatibility operations route; converge into canonical Execution. |
| FailureRecoveryLab | CONVERGE | Reliability & Operations → Recovery/Resilience specialist view. |
| ConnectorFabric | KEEP | Canonical connector/provider resource. |
| ContentEngine | CONVERGE | Sector/content specialist view; backend content state remains authoritative. |
| ContentQuality | REAL-BIND | Quality evidence/telemetry; no synthetic history. |
| Council | CONVERGE | Governance specialist view; consolidate with canonical governance/council surfaces. |
| Dashboard | CONVERGE | Mission Control/System Situation should be the primary operational projection. |
| DataFlowVisualizer | CONVERGE | Shared Graph Engine/data-flow view. |
| DeploymentTopology | KEEP | Infrastructure topology/evidence view. |
| Director | CONVERGE | Specialist operator view over backend status; not a second director/execution authority. |
| Dreams | CONVERGE | AI Fabric learning/memory view; runtime counters come only from backend evidence. |
| EmailService | KEEP | Domain service administration; governed mutation paths. |
| EventDashboard | CONVERGE | Reliability/observability event view. |
| Features | DEPRECATE | Product/feature catalog compatibility surface; not an operational authority. |
| FinalPlatformCertification | CONVERGE | Platform Certification canonical evidence surface. |
| FleetIntelligence | KEEP | Fleet/operational intelligence specialist view. |
| GitHubConnector | REAL-BIND | Provider/connector specialist view; CI status must remain backend-derived. |
| GovernanceOperations | KEEP | Canonical governance control surface. |
| Guardian | KEEP | Security operations specialist surface; mutations governed through KCPG. |
| Heartbeat | REAL-BIND | Live heartbeat telemetry only; empty/unknown when backend has no records. |
| IncidentCenter | KEEP | Canonical incident/reliability surface. |
| Integrations | CONVERGE | Connector Fabric integration/provider view. |
| IntelligenceLearningOperations | CONVERGE | AI Fabric / Reliability intelligence view. |
| KnowledgeBase | REAL-BIND | Keep useful knowledge domain; empty state explicitly means no backend records. |
| LiveLogs | KEEP | Operational evidence stream; backend/realtime truth required. |
| MISManager | KEEP | Domain management surface; governed mutations. |
| Marketplace | KEEP | Domain/provider catalog; certification state must be backend-derived. |
| Messenger | KEEP | Operator communications surface; not a control authority. |
| MetaEngine | CONVERGE | Platform/meta diagnostics specialist view; no independent engine authority. |
| Monitoring | CONVERGE | Reliability & Operations canonical health view. |
| Notifications | KEEP | Operator notification surface. |
| PDFMerger | KEEP | Utility/domain workflow; no platform authority. |
| PayloadInspector | KEEP | Read-only diagnostic/evidence tool. |
| PlatformCertification | KEEP | Canonical platform certification resource. |
| Posts | REAL-BIND | Content domain; governed create/delete/retry commands only. |
| Predictions | REAL-BIND | Forecast telemetry only; no forecast series means no chart. |
| PrometheusMetrics | REAL-BIND | Observability query surface; live metrics must come from actual provider. |
| PromotionOperations | KEEP | Capability/provider promotion workflow with lifecycle evidence. |
| Pulse | REAL-BIND | Operational pulse telemetry; thresholds should be treated as control configuration, not health evidence. |
| ReconciliationDesk | KEEP | Canonical reconciliation control/evidence surface. |
| Reflexes | CONVERGE | Automation/security specialist view; governed commands only. |
| ReliabilityOperations | KEEP | Canonical Reliability & Operations resource. |
| RuleBuilder | KEEP | Policy/rule authoring and test surface; simulation is explicitly test-only. |
| Scheduler | KEEP | Scheduling domain surface; execution remains backend-authoritative. |
| SectorPlatform | KEEP | Canonical sector resource. |
| Security | CONVERGE | Security & Governance canonical resource. |
| SecurityGovernance | KEEP | Canonical security/governance resource. |
| ServiceDetail | CONVERGE | Resource detail for services/dependencies; feed from authoritative health. |
| Settings | KEEP | Operator/system settings; privileged changes must remain governed. |
| SocialAccounts | REAL-BIND | Credential/account registry; never expose raw provider secrets. |
| SystemArchitecture | KEEP | Architecture/evidence reference surface. |
| SystemCommandCenter | CONVERGE | Mission Control/System Situation primary operational projection. |
| SystemSituation | KEEP | Canonical situation/read model. |
| Tasks | KEEP | Work/task read model; execution status from backend. |
| Tenants | KEEP | Security/tenancy administration. |
| Traces | CONVERGE | Reliability/observability trace view. |
| UniversalSwitch | CONVERGE | Shared operator/search/navigation control, not a separate authority. |
| Users | KEEP | Identity/role administration. |
| WorkflowRuns | CONVERGE | Execution resource/run history view. |
| Workflows | KEEP | Workflow definition/domain surface; execution remains canonical. |
| WorkforceOperations | CONVERGE | AI Fabric worker operations view. |
| Workspaces | KEEP | Workspace isolation/administration. |

## Certification rules applied

1. A page is not an authority merely because it renders a control.
2. Read-model state must remain distinguishable from missing, stale, or failed data.
3. Empty backend results are not converted into healthy/zero/success claims unless the contract explicitly defines that semantics.
4. Consequential mutations continue through the governed KCPG/Action Kernel path.
5. Specialist pages may remain visually rich and operationally useful while converging underneath to the canonical resource model.
6. No page in this pass is granted independent execution, authorization, ledger, verification, or reconciliation authority.

## P15 outcome

The Command Center now has a page-level governance map rather than an unbounded collection of screens. The next work should prioritize **REAL-BIND** rows where the backend contract is incomplete or ambiguous, and **CONVERGE** rows where duplicate presentation should be folded into the canonical resource planes.
