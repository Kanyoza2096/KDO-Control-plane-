# P1 Control Plane Shell Integration

## Implemented

1. `components/control-plane/ResourceShell.tsx`
2. `components/control-plane/ResourceSection.tsx`
3. `lib/controlPlaneResources.ts`
4. Mobile application scroll rebase in `App.tsx`
5. `MobileBottomNav` converted to a compatibility no-op
6. Phone topbar converted from sticky to normal document flow

## First consumers

The first resource families to migrate are:

1. Executions — ExecutionOperations / ExecutionDetail / ExecutionEvidence / ExecutionLedger
2. Providers — ConnectorFabric / Integrations / GitHubConnector
3. Capabilities — Capabilities / CapabilityTestLab
4. Incidents — IncidentCenter / FailureRecoveryLab
5. Workers — AIWorkforce / AutonomousLoop / Director
6. Sectors — sector action and activation surfaces

## Migration rule

Do not rewrite page internals first. Wrap and converge them behind the resource contract, then progressively move their existing panels into the canonical tabs.

## Safety rule

ResourceShell is presentation metadata. It must never become a direct provider client or a second command dispatcher.
