# KDO P46 — Universal Truth & Evidence Certification

P46 establishes a shared certification model for operational truth projections. It does **not** certify the platform, authorize commands, or select an authoritative source.

## Rules

- `CERTIFIED` means the displayed projection has fresh observed evidence, authoritative source identity, and an evidence fingerprint.
- `DEGRADED` means required evidence is stale.
- `CONFLICTED` means authoritative sources disagree; the browser does not choose a winner.
- `UNKNOWN` means evidence is unavailable or no observation exists.
- `UNPROVEN` means observations exist but required traceability evidence is incomplete.

## Boundary

`TruthCertification` is a read-model/projection concern only. It never dispatches commands, changes lifecycle state, grants authorization, or replaces KCPG/Action Kernel authority.

## Canonical surfaces audited

Execution, Connector Fabric, AI Fabric, Reliability & Operations, Security & Governance, Sector Platform, and Platform Certification.
