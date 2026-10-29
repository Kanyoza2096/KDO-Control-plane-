# KDO Command Center vNext P2 — Canonical Execution Resource

Status: **STATIC GATE PASS**

## What changed
The Command Center now has a canonical `execution` resource that converges the former Execution Operations, Execution Detail, Receipt Propagation, and Execution Ledger surfaces.

The resource exposes:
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

## Compatibility
The former execution page IDs remain registered for compatibility but are marked legacy and hidden from primary navigation. They resolve to the canonical `execution` resource:

- `executionoperations`
- `executiondetail`
- `executionevidence`
- `executionledger`

## Authority safety
P2 does **not** introduce:
- a second execution engine
- browser-side execution authority
- a second authorization system
- a second ledger
- browser-side reconciliation authority

The resource consumes the existing authoritative read APIs and retains the existing observation-only execution contract.

## Truth safety
The UI preserves the distinction between requested, queued, started, provider-confirmed, verified, and attributed outcome states. Missing evidence is not converted to healthy/successful state.

## Mobile
The resource uses normal document flow, responsive tables, horizontally scrollable resource tabs, and no fixed mobile navigation.

## Verification
`npm run test:p2-execution` -> **PASS**

A full TypeScript build was not claimable in the supplied archive because `node_modules` is absent. A global `tsc` invocation therefore reports dependency-resolution failures across the pre-existing project. Those are environment limitations, not P2 certification failures.
