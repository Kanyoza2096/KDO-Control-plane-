# P65 — Truth Assembly

## Purpose
P65 defines how Command Center constructs an operator-facing truth situation from authoritative evidence without becoming an authority itself.

## Contract
`kdo.truth-assembly/v1`

## Boundary
`authoritative reads / receipts / verification / reconciliation -> truth assembly -> operator projection`

Truth assembly is projection-only. It cannot authorize actions, execute actions, mutate providers, or upgrade weak evidence.

## State precedence
CONFLICTED > STALE > UNKNOWN > UNPROVEN > DEGRADED > HEALTHY.

An empty source set is UNKNOWN. Projection-generated timestamps never replace source observation timestamps.

## Relationship to previous passes
- P60 established the master architecture.
- P61 established the platform/Command Center boundary.
- P62 established surface authority modes.
- P63 established claim provenance.
- P64 established evidence lineage.
- P65 establishes conservative multi-source truth assembly.

## Certification principle
A Command Center situation may be more useful than any single source because it assembles evidence, but it may never be more authoritative than the authoritative sources from which it was assembled.
