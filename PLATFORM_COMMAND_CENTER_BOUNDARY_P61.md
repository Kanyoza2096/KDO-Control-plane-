# P61 — Platform / Command Center Boundary

## Purpose

P61 establishes that KDO is a whole platform while Command Center is the operator/control-plane surface over that platform.

Command Center may project authoritative state and submit governed operator intent. It must not become a second execution authority, authorization authority, provider gateway, durable ledger, or backend runtime.

## Ownership

| Phase | Primary owner | Command Center role |
|---|---|---|
| 1 Core Rebase | Platform | Certification |
| 2 Action Kernel | Platform | Operation |
| 3 Connector Fabric | Platform | Operation |
| 4 Sector Platform | Platform | Operation |
| 5 Intelligence | Platform | Operation |
| 6 Safe AI | Shared | Governance |
| 7 Autonomous Workers | Platform | Operation |
| 8 Security/Tenancy | Platform | Governance |
| 9 Reliability/Observability | Shared | Investigation |
| 10 Production Certification | Shared | Certification |

## Certification rule

A Command Center archive can certify frontend projection/boundary behavior. It cannot claim full implementation of backend-required phases without authoritative backend evidence.

## Canonical relationship

```text
Command Center
  ↓ governed interface
KCPG / authoritative API boundary
  ↓
KDO platform services
  ↓
Action Kernel / AI runtime / Connector Fabric / Providers
```

The frontend must remain a projector and operator surface.
