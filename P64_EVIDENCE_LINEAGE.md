# P64 — Evidence Lineage

P64 makes evidence lineage a first-class Command Center projection contract.

## Purpose

P63 established provenance for individual claims. P64 establishes the typed lineage graph connecting observations, receipts, verification, reconciliation, evidence, claims, attributed effects and independently observed business outcomes.

Canonical chain:

`Observation → Receipt → Verification → Reconciliation → Attributed Effect → Business Outcome (correlation only)`

The final relationship is explicitly correlation, not causation.

## Authority boundary

P64 is projection-only. Lineage explains how a claim or effect is supported; it never grants execution, authorization, provider or backend authority.

## Truth safety

UNKNOWN, UNPROVEN, STALE and CONFLICTED nodes cannot silently become VERIFIED or CERTIFIED. A provider receipt remains evidence of provider response, not proof of final system state. Verification and reconciliation remain distinct.

## Certification

The P64 gate checks the contract, page, registry, documentation, mobile layout constraints and absence of direct execution primitives, plus P61–P63 regression invariants.
