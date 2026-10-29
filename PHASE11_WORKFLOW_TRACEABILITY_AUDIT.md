# Phase 11 — Workflow Source Traceability

Generated: 2026-10-14T20:44:57.212Z

> Static source analysis only. It does not invoke APIs, execute business operations, or certify end-to-end behavior.

## Summary

- Page registry modules parsed: 104
- Page modules present: 104
- Pages with network/API source evidence: 92
- Pages with interactive source evidence: 89
- Pages referencing a governed command ID: 22
- Pages without direct network evidence: 12

## Review queue

- **control-plane-convergence** — NO_DIRECT_NETWORK_EVIDENCE_FOUND; module: src/pages/ControlPlaneConvergence/index.tsx
- **master-architecture** — NO_DIRECT_NETWORK_EVIDENCE_FOUND; module: src/pages/MasterArchitecture/index.tsx
- **platform-boundary** — NO_DIRECT_NETWORK_EVIDENCE_FOUND; module: src/pages/PlatformBoundary/index.tsx
- **claim-provenance** — NO_DIRECT_NETWORK_EVIDENCE_FOUND; module: src/pages/ClaimProvenance/index.tsx
- **evidence-lineage** — NO_DIRECT_NETWORK_EVIDENCE_FOUND; module: src/pages/EvidenceLineage/index.tsx
- **truth-assembly** — NO_DIRECT_NETWORK_EVIDENCE_FOUND; module: src/pages/TruthAssembly/index.tsx
- **truth-decision-readiness** — NO_DIRECT_NETWORK_EVIDENCE_FOUND; module: src/pages/TruthDecisionReadiness/index.tsx
- **decision-context** — NO_DIRECT_NETWORK_EVIDENCE_FOUND; module: src/pages/DecisionContext/index.tsx
- **surface-authority** — NO_DIRECT_NETWORK_EVIDENCE_FOUND; module: src/pages/SurfaceAuthority/index.tsx
- **tool-governance** — NO_DIRECT_NETWORK_EVIDENCE_FOUND; module: src/pages/ToolGovernance/index.tsx
- **final-platform-certification** — NO_DIRECT_NETWORK_EVIDENCE_FOUND; module: src/pages/FinalPlatformCertification/index.tsx
- **payload** — NO_DIRECT_NETWORK_EVIDENCE_FOUND; module: src/pages/PayloadInspector/index.tsx

## Full page-level trace

| Page | Module | API exports referenced | Endpoint literals | Governed commands | Interactive evidence |
|---|---|---:|---:|---:|---|
| system-command-center | src/pages/SystemCommandCenter/index.tsx | 1 | 0 | 0 | yes |
| system-situation | src/pages/SystemSituation/index.tsx | 1 | 0 | 0 | yes |
| control-plane-convergence | src/pages/ControlPlaneConvergence/index.tsx | 0 | 0 | 0 | not detected |
| operational-command-surface | src/pages/OperationalCommandSurface/index.tsx | 1 | 0 | 0 | yes |
| execution-evidence | src/pages/ExecutionEvidence/index.tsx | 1 | 0 | 0 | yes |
| execution-detail | src/pages/ExecutionDetail/index.tsx | 1 | 0 | 0 | yes |
| execution-ledger | src/pages/ExecutionLedger/index.tsx | 1 | 0 | 0 | yes |
| reliability-operations | src/pages/ReliabilityOperations/index.tsx | 1 | 0 | 0 | yes |
| reconciliation-desk | src/pages/ReconciliationDesk/index.tsx | 1 | 0 | 1 | yes |
| connector-fabric | src/pages/ConnectorFabric/index.tsx | 1 | 0 | 0 | yes |
| dashboard | src/pages/Dashboard/index.tsx | 1 | 0 | 0 | yes |
| capabilities | src/pages/Capabilities/index.tsx | 1 | 0 | 0 | yes |
| platform-integration | src/pages/PlatformIntegration/index.tsx | 1 | 0 | 0 | yes |
| resource-catalog | src/pages/ResourceCatalog/index.tsx | 1 | 0 | 0 | yes |
| capability-test-lab | src/pages/CapabilityTestLab/index.tsx | 1 | 0 | 0 | yes |
| failure-recovery-lab | src/pages/FailureRecoveryLab/index.tsx | 1 | 0 | 3 | yes |
| business-activation | src/pages/BusinessActivation/index.tsx | 1 | 0 | 4 | yes |
| business-operating-control | src/pages/BusinessOperatingControl/index.tsx | 1 | 0 | 0 | yes |
| sector-platform | src/pages/SectorPlatform/index.tsx | 1 | 0 | 0 | yes |
| ai-fabric | src/pages/AIFabric/index.tsx | 1 | 0 | 0 | yes |
| master-architecture | src/pages/MasterArchitecture/index.tsx | 0 | 0 | 0 | not detected |
| platform-boundary | src/pages/PlatformBoundary/index.tsx | 0 | 0 | 0 | not detected |
| claim-provenance | src/pages/ClaimProvenance/index.tsx | 0 | 0 | 0 | not detected |
| evidence-lineage | src/pages/EvidenceLineage/index.tsx | 0 | 0 | 0 | not detected |
| truth-assembly | src/pages/TruthAssembly/index.tsx | 0 | 0 | 0 | not detected |
| truth-decision-readiness | src/pages/TruthDecisionReadiness/index.tsx | 0 | 0 | 0 | not detected |
| decision-context | src/pages/DecisionContext/index.tsx | 0 | 0 | 0 | not detected |
| governance-handoff | src/pages/GovernanceHandoff/index.tsx | 0 | 0 | 0 | not detected |
| governance-outcome | src/pages/GovernanceOutcome/index.tsx | 0 | 0 | 0 | not detected |
| surface-authority | src/pages/SurfaceAuthority/index.tsx | 0 | 0 | 0 | not detected |
| ai-control-plane | src/pages/AIControlPlane/index.tsx | 1 | 0 | 0 | yes |
| tool-governance | src/pages/ToolGovernance/index.tsx | 0 | 0 | 0 | yes |
| brain | src/pages/AIBrain/index.tsx | 1 | 0 | 0 | yes |
| council | src/pages/Council/index.tsx | 1 | 0 | 0 | yes |
| director | src/pages/Director/index.tsx | 1 | 0 | 6 | yes |
| workforce | src/pages/AIWorkforce/index.tsx | 1 | 0 | 0 | yes |
| workforce-operations | src/pages/WorkforceOperations/index.tsx | 1 | 0 | 0 | yes |
| governance-operations | src/pages/GovernanceOperations/index.tsx | 1 | 0 | 0 | yes |
| security-governance | src/pages/SecurityGovernance/index.tsx | 1 | 0 | 0 | yes |
| execution | src/pages/Execution/index.tsx | 1 | 0 | 0 | yes |
| execution-operations | src/pages/ExecutionOperations/index.tsx | 1 | 0 | 0 | yes |
| intelligence-learning-operations | src/pages/IntelligenceLearningOperations/index.tsx | 1 | 0 | 0 | yes |
| certification-operations | src/pages/CertificationOperations/index.tsx | 1 | 0 | 0 | yes |
| promotion-operations | src/pages/PromotionOperations/index.tsx | 1 | 0 | 0 | yes |
| backend-integrity-operations | src/pages/BackendIntegrityOperations/index.tsx | 1 | 0 | 0 | yes |
| final-platform-certification | src/pages/FinalPlatformCertification/index.tsx | 0 | 0 | 0 | not detected |
| platform-certification | src/pages/PlatformCertification/index.tsx | 1 | 0 | 0 | yes |
| metaengine | src/pages/MetaEngine/index.tsx | 1 | 0 | 3 | yes |
| condition | src/pages/ConditionEngine/index.tsx | 1 | 0 | 0 | yes |
| aiengine | src/pages/AIEngine/index.tsx | 1 | 0 | 1 | yes |
| aichat | src/pages/AIChat/index.tsx | 1 | 0 | 1 | yes |
| aiprofiles | src/pages/AIProfiles/index.tsx | 1 | 0 | 1 | yes |
| architecture | src/pages/SystemArchitecture/index.tsx | 1 | 0 | 0 | not detected |
| deployment-topology | src/pages/DeploymentTopology/index.tsx | 1 | 0 | 0 | yes |
| circulation | src/pages/Circulation/index.tsx | 1 | 0 | 2 | yes |
| fleet-intelligence | src/pages/FleetIntelligence/index.tsx | 1 | 0 | 0 | yes |
| pulse | src/pages/Pulse/index.tsx | 1 | 0 | 1 | yes |
| heartbeat | src/pages/Heartbeat/index.tsx | 1 | 0 | 0 | yes |
| events | src/pages/EventDashboard/index.tsx | 1 | 0 | 0 | yes |
| workflows | src/pages/Workflows/index.tsx | 1 | 0 | 0 | yes |
| workflowruns | src/pages/WorkflowRuns/index.tsx | 1 | 0 | 0 | yes |
| posts | src/pages/Posts/index.tsx | 1 | 0 | 4 | yes |
| dataflow | src/pages/DataFlowVisualizer/index.tsx | 1 | 0 | 0 | yes |
| reflexes | src/pages/Reflexes/index.tsx | 1 | 0 | 1 | yes |
| dreams | src/pages/Dreams/index.tsx | 1 | 0 | 1 | yes |
| incident | src/pages/IncidentCenter/index.tsx | 1 | 0 | 2 | yes |
| guardian | src/pages/Guardian/index.tsx | 1 | 0 | 5 | yes |
| livelogs | src/pages/LiveLogs/index.tsx | 1 | 0 | 0 | yes |
| traces | src/pages/Traces/index.tsx | 1 | 0 | 0 | yes |
| monitoring | src/pages/Monitoring/index.tsx | 1 | 0 | 0 | yes |
| prometheus | src/pages/PrometheusMetrics/index.tsx | 1 | 0 | 0 | yes |
| predictions | src/pages/Predictions/index.tsx | 1 | 0 | 0 | not detected |
| analytics | src/pages/Analytics/index.tsx | 1 | 0 | 0 | yes |
| apianalytics | src/pages/ApiAnalytics/index.tsx | 1 | 0 | 0 | yes |
| tasks | src/pages/Tasks/index.tsx | 1 | 0 | 0 | yes |
| scheduler | src/pages/Scheduler/index.tsx | 1 | 0 | 0 | yes |
| autonomous | src/pages/AutonomousLoop/index.tsx | 1 | 0 | 2 | yes |
| security | src/pages/Security/index.tsx | 1 | 0 | 0 | yes |
| audit | src/pages/AuditLogs/index.tsx | 1 | 0 | 0 | yes |
| settings | src/pages/Settings/index.tsx | 1 | 1 | 0 | yes |
| workspaces | src/pages/Workspaces/index.tsx | 1 | 0 | 1 | yes |
| users | src/pages/Users/index.tsx | 1 | 0 | 0 | yes |
| tenants | src/pages/Tenants/index.tsx | 1 | 0 | 0 | yes |
| apimanager | src/pages/APIManager/index.tsx | 1 | 0 | 2 | yes |
| brands | src/pages/Brands/index.tsx | 1 | 0 | 1 | yes |
| integrations | src/pages/Integrations/index.tsx | 1 | 0 | 0 | not detected |
| social | src/pages/SocialAccounts/index.tsx | 1 | 0 | 2 | yes |
| notifications | src/pages/Notifications/index.tsx | 1 | 0 | 0 | yes |
| messenger | src/pages/Messenger/index.tsx | 1 | 0 | 0 | yes |
| knowledge | src/pages/KnowledgeBase/index.tsx | 1 | 0 | 1 | yes |
| features | src/pages/Features/index.tsx | 1 | 0 | 0 | yes |
| competitors | src/pages/Competitors/index.tsx | 1 | 0 | 0 | yes |
| quality | src/pages/ContentQuality/index.tsx | 1 | 0 | 0 | yes |
| content | src/pages/ContentEngine/index.tsx | 1 | 0 | 1 | yes |
| github | src/pages/GitHubConnector/index.tsx | 1 | 0 | 0 | yes |
| rules | src/pages/RuleBuilder/index.tsx | 1 | 0 | 0 | yes |
| switch | src/pages/UniversalSwitch/index.tsx | 1 | 0 | 0 | yes |
| email | src/pages/EmailService/index.tsx | 1 | 0 | 0 | yes |
| pdf | src/pages/PDFMerger/index.tsx | 1 | 0 | 0 | yes |
| payload | src/pages/PayloadInspector/index.tsx | 0 | 0 | 0 | yes |
| marketplace | src/pages/Marketplace/index.tsx | 1 | 0 | 0 | yes |
| mis | src/pages/MISManager/index.tsx | 1 | 0 | 0 | yes |
| community | src/pages/CommunityCouncil/index.tsx | 1 | 0 | 0 | yes |
| servicedetail | src/pages/ServiceDetail/index.tsx | 1 | 0 | 0 | yes |

## Interpretation

- A page can use hooks or domain services that call the API indirectly; no direct evidence is a review prompt, not proof that the page is disconnected.
- A visible interaction does not prove it persists data or completes a backend operation.
- High-risk operations must continue through KCPG governed commands and ActionIntent verification.
- Customer application parity and live production readiness remain unassessed.
