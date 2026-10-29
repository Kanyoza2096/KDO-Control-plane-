# KDO Command Center vNext — Phase 3 Connector Fabric

## Status
Implemented against the supplied canonical KDO runtime source and current frontend route contract.

## Canonical evidence used
- `GET /api/v1/system/connectors` — supported connector inventory.
- `GET /api/v1/integrations/status` — provider-neutral connector health observations.
- Canonical V69 connector activation registry and certification services — used as architectural boundary evidence, not presented as UI data because no dedicated operator read route is exposed in the supplied route manifest.

## Implemented
- Expanded Connector Fabric into a backend-observed provider evidence surface.
- Cross-references supported connector inventory with health observations when the platform key matches.
- Exposes healthy/unhealthy/unknown without manufacturing state.
- Displays health mode and configured-account evidence only when returned by the backend.
- Explicitly marks certification/activation registry as `NOT EXPOSED` rather than inventing registry state.
- Makes the action boundary visible: provider evidence → eligibility/governance → Action Kernel → provider receipt → canonical outcome → verification.
- Preserves AI Provider Port separation: AIReceipt/intelligence evidence is not execution authority.
- No provider-direct mutation controls were added.
- No second execution engine, workflow engine, local authoritative state, synthetic telemetry, or guessed certification state was introduced.
- Preserves mobile-first layout and readable touch targets.

## Important canonical distinction
The runtime registry defines states including REGISTERED, CERTIFIED, ACTIVE, DEGRADED, EXPIRED, REVOKED and SUPERSEDED. Registry state is governance input only and does not grant authority or execution. The frontend therefore does not display these as live per-connector states without an authoritative operator read route.

## Remaining backend contract gap
A dedicated operator read model for connector activation/certification evidence is still not exposed by the supplied route manifest. Phase 3 does not manufacture that route in the frontend. A future backend contract can expose workspace-scoped registry evidence, certification fingerprints/expiry, drift reasons, and activation eligibility; the Command Center can then project those fields directly.

## Validation
Source-level inspection performed against the canonical backend services and route handlers. Dependency-backed TypeScript/build certification remains blocked by the environment because `node_modules` is not installed. Real-device/mobile and live-backend E2E certification remain external release gates.
