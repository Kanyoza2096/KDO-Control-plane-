# P2 — Canonical Execution Resource

## Objective
Converge Execution Operations, Execution Detail, Receipt Propagation, and Execution Ledger into one Command Center resource surface.

## Canonical resource
`execution`

Tabs:
- Overview
- Intent
- Governance
- Timeline
- Receipt
- Verification
- Reconciliation
- Evidence
- Actions
- Certification

## Authority invariant
The browser is an observation/projector surface. P2 introduces no executor, worker, authorization authority, ledger, receipt authority, verification authority, or reconciliation authority.

## Compatibility
Legacy page IDs remain in the registry, but canonical aliases route `executionoperations`, `executiondetail`, `executionevidence`, and `executionledger` to the unified `execution` resource.

## Truth invariant
`REQUESTED ≠ QUEUED ≠ STARTED ≠ PROVIDER_CONFIRMED ≠ VERIFIED ≠ OUTCOME_ATTRIBUTED`.
Missing evidence is never rendered as success.

## Mobile invariant
The resource uses normal document flow on phones, horizontally scrollable tabs, responsive tables, readable typography, and no fixed mobile navigation.

## Certification gate
- unified execution page exists
- legacy execution IDs resolve to canonical execution resource
- no browser-side mutation/execution controls are exposed
- workspace scope is required for execution detail inspection
- authoritative read endpoints remain the existing backend APIs
