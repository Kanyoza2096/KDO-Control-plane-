# KDO Command Center vNext — Phase 1 Architectural Rebase

Release base: 2.45.0

## Implemented
- Canonical System Situation surface bound to `GET /api/v1/command-center/read-model`.
- Receipt Propagation drilldown bound to existing authoritative Decision and ActionIntent evidence routes.
- Connector Fabric surface bound to existing connector inventory/health and AI configuration routes.
- API client methods added only for mounted backend contracts.
- Existing mobile-first shell, visual system, evidence semantics and governed mutation boundaries preserved.

## Explicitly not invented
- No new execution engine.
- No provider-direct UI calls.
- No synthetic execution ledger rows.
- No sector-pack execution endpoints where the backend package does not expose them.
- No AI execution authority.
- No conversion of HTTP/provider availability into business success.

## Canonical boundaries represented
Signal → Decision → Governance → ActionIntent → Action Kernel → Durable execution → Connector → Provider Receipt → Verification → Reconciliation.

The Command Center remains an operator/evidence projection over KDO state.
