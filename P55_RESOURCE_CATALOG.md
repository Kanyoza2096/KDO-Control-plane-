# KDO P55 — Enterprise Resource Catalog / Platform Inventory

## Objective
Promote KDO's existing resource vocabulary into a first-class, read-only enterprise resource catalog without introducing a second authority or inventing runtime state.

## Concept absorbed
Modern platform/control-plane systems commonly provide a unified inventory of resources so operators can discover providers, connectors, capabilities, actions, executions, workers, sectors, workspaces, evidence, incidents, and recovery objects from one surface.

## KDO implementation
- Versioned catalog contract: `kdo.resource-catalog/v1`.
- Existing `CONTROL_PLANE_RESOURCES` remains the canonical vocabulary; P55 does not create a second resource taxonomy.
- Runtime records are projected only from existing backend/KCPG read contracts for providers, connectors, capabilities, and workspaces.
- Missing runtime records are not synthesized.
- Lifecycle values normalize to `NOT_BOUND → BOUND → CERTIFIED → ACTIVE`, otherwise `UNKNOWN`.
- Observation is separate from lifecycle.
- Workspace identity is contextual metadata, never authority.
- The catalog is explicitly read-only and cannot bind, certify, activate, revoke, or execute resources.

## Authority boundary
`Browser catalog → KCPG read contract → authoritative backend`

No catalog action dispatches through a browser-side command authority.

## Deliberate non-claims
P55 does not claim that every resource kind is already exposed by the backend. The catalog intentionally displays unknown/unexposed kinds as missing runtime records. It also does not claim that lifecycle values are authoritative unless supplied by the backend record.

## Validation
Run:
`node scripts/p55-resource-catalog-certify.mjs`

The certification checks the contract, page registration, explicit runtime/unknown posture, projection-only boundary, versioning, and absence of command dispatch from the catalog surface.
