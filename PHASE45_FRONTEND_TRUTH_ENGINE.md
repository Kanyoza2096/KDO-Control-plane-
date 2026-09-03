# KDO Phase 45 — Unified Frontend State & Truth Engine

## Scope
Frontend only. No gateway/backend modifications.

## Objective
Prevent impossible or misleading UI states by centralizing lifecycle semantics for operator-facing surfaces.

## Canonical states
- loading
- observed
- pending
- acknowledged
- verified
- stale
- failed
- uncertain

## Core invariant
Only `verified` is authoritative.

A surface can be connected, loaded, observed, acknowledged, or stale without being verified.

## State transitions
Transitions are explicit and table-driven. Invalid transitions are rejected without mutating the current state and produce a bounded frontend error metric.

## Implementation
- `src/lib/frontendTruth.ts`: deterministic state machine and authority predicates.
- `src/store/useFrontendTruthStore.ts`: centralized surface state.
- `src/components/system/TruthStateBadge.tsx`: compact operator status indicator.
- `src/components/system/TruthStatePanel.tsx`: cross-surface authority matrix.

## Security/resilience implications
The UI cannot infer verification merely from network connectivity. Failed, pending, acknowledged, stale, and uncertain states remain non-authoritative.

## Complexity
State transitions are O(1). Surface lookup is O(1) average. The matrix render is O(S) where S is the number of registered frontend surfaces.

## Production gate
Release certification still requires dependency-resolved typecheck/build, unit tests for every transition, integration tests for command/realtime flows, and fault injection covering reconnect, stale data, acknowledgement without verification, and failed mutations.
