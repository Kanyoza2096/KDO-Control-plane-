# P25 — Evidence Freshness & Observation Ownership

## Rule
A browser fetch timestamp is not a platform observation timestamp.

Shared operational contracts must use an explicit backend `observedAt` / `observed_at` value when one exists. If it does not exist, the contract reports `UNKNOWN` (or `NOT_OBSERVED` for a static structural gate) rather than manufacturing a timestamp with `new Date()`.

## Scope
- Final platform certification gate: structural gate is `NOT_OBSERVED` until live evidence supplies an observation timestamp.
- Certification operations: backend read-model timestamp only.
- Execution operations: backend read-model/execution/connector timestamp only.
- Intelligence and learning: backend source timestamp only.
- Workforce operations: backend source timestamp only.
- Promotion operations: backend source timestamp only.
- Backend integrity snapshot: only probe timestamps supplied by the probe source are eligible.

## Safety consequence
Freshness must be evaluated from authoritative evidence. A successful browser request can be labelled `REFRESHED`; it must not be labelled `OBSERVED` unless the backend supplied the observation timestamp.
