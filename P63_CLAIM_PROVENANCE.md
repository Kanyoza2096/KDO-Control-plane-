# P63 — Claim Provenance

P63 makes evidence provenance a first-class Command Center projection contract.

## Purpose

A Command Center surface may display a claim only with an explicit posture describing its source, derivation and evidence state. This prevents frontend-derived state, correlation or missing data from being mistaken for authoritative execution truth.

## Claim ladder

DESCRIPTIVE → OBSERVED → VERIFIED → CERTIFIED

UNKNOWN, UNPROVEN, STALE and CONFLICTED are explicit non-success states.

## Provenance

Each consequential claim can identify:
- claim ID and surface
- evidence authority
- direct/derived/correlated/certified provenance
- observation time
- evidence references
- source references
- confidence where applicable
- supersession/conflict references

## Authority boundary

P63 is projection-only. Provenance does not grant execution or authorization authority. The Command Center remains a control/investigation/certification surface over authoritative KDO platform services.

## Important invariant

A correlated Business Outcome does not prove that an Attributed Effect caused that outcome. Correlation remains a measurement relationship until an explicit causal contract proves otherwise.

## Validation

The P63 certification checks the contract, page, registry, documentation, mobile layout constraints, and absence of direct execution primitives.
