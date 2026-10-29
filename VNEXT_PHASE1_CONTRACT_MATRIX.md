# KDO Command Center vNext — Phase 1 Contract Matrix

| Surface | Frontend source | Canonical backend contract | Authority | Status |
|---|---|---|---|---|
| System Situation | `src/pages/SystemSituation` | `GET /api/v1/command-center/read-model` | CommandCenterReadModel | IMPLEMENTED |
| Command Center homepage | `src/pages/SystemCommandCenter` | `GET /command-center/read-model` plus existing runtime projections | backend read model | REBASED |
| Receipt Propagation | `src/pages/ExecutionEvidence` | `GET /api/v1/control-plane/action-intents/{intent_id}/evidence`; `GET /api/v1/decisions/{decision_id}/execution-evidence` | Action outbox + execution ledger / decision evidence | IMPLEMENTED |
| Connector Fabric | `src/pages/ConnectorFabric` | `GET /api/v1/system/connectors`; `GET /api/v1/integrations/status` | connector inventory + health | IMPLEMENTED |
| AI Fabric | `src/pages/ConnectorFabric` | `GET /api/v1/ai/config` | AI provider configuration | OBSERVATION ONLY |
| Execution Operations | `src/pages/ExecutionOperations` | `GET /command-center/read-model`; `GET /runtime/workforce-execution`; `GET /system/connectors` | execution/read model | PRESERVED |
| Action mutation | existing governed command layer | `POST /commands/{commandId}` and canonical KCPG paths | KCPG / Governance / Action Kernel | PRESERVED |
| Sector Pack portfolio | — | No mounted frontend/backend portfolio route was found in the supplied route manifest | sector-pack backend | NOT EXPOSED |
| Provider detail / certification registry | — | Registry/health logic exists in backend services, but no dedicated operator read route was found in the supplied route manifest | connector registry + health control | CONTRACT GAP |
| Execution ledger explorer | — | Durable ledger service exists, but no dedicated list/read operator route was found in the supplied route manifest | durable execution ledger | CONTRACT GAP |
| Reconciliation desk | existing recovery/evidence surfaces | `/outbox/{workspace_id}/item/{item_id}/reconcile` exists as a governed mutation route | reconciliation plane | CONTRACT EXISTS / UI GAP |

## Canonical rules enforced
- UI is read/evidence projection; it does not execute providers directly.
- AI configuration/receipts are intelligence evidence and do not grant action authority.
- Receipt, verification and business outcome remain separate concepts.
- Missing backend data remains `UNKNOWN`, `NOT EXPOSED`, or equivalent; no synthetic values are introduced.
- Workspace scope is carried by the existing API transport.

## Validation boundary
The supplied frontend package has no local `node_modules`, so dependency-backed TypeScript/build certification could not be completed in this environment. Static TypeScript parsing was attempted with the installed compiler; reported changed-file issues were limited to missing React type/module dependencies already affecting the package environment.
