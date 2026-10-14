# Phase 79 — Evidence Relationship Graph

The investigation Cause view now exposes a compact evidence relationship graph: SIGNAL → DECISION → COMMAND → TRANSACTION → CORRELATED EVENTS → VERIFICATION.

Relationships are created only from explicit identifiers or durable records already present in the contract. Correlation is not treated as causation. Missing records remain UNKNOWN, and HTTP success is never promoted to verification. No synthetic telemetry, timestamps, events, or causal edges are generated.
