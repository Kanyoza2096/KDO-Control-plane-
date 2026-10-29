# Phase 90 — Module Integrity Baseline

Scope: Knowledge Base, Posts, Brands, Scheduler, Director, Workflows. This phase checks that each module is present and registered, and establishes the evidence rules used in the following phases. Presence is not a runtime pass.

## Rules
- A backend failure is not an empty collection.
- A missing field is unknown, not a zero, healthy state, generated ID, or current timestamp.
- Empty successful results replace previous projections instead of leaving stale records visible.
- Mutations stay disabled when the actual command contract and verified outcome path are unavailable.
