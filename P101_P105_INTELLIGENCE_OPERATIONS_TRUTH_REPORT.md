# KDO v2.64.0 — Phases 101–105

## Scope

This batch hardens backend truth and outcome verification in Meta Engine and Incident Center. It does not claim live KCPG/backend verification.

## Changes

- **P101 — Incident evidence:** records without stable incident IDs are excluded with disclosure. Missing severity/status remain `unknown` rather than being silently promoted to medium/investigating. Missing affected-node counts remain null.
- **P102 — Meta status truth:** missing status no longer defaults to `ok`; incident-feed absence is not represented as zero open incidents; diagnosis availability/count is sourced from the diagnoses endpoint rather than a hardcoded `ready` label.
- **P103 — Topology identity:** engine, diagnosis and dependency-graph rows without stable identities are excluded from rendered lists instead of receiving generated positional IDs/names.
- **P104 — Missing telemetry:** unavailable load no longer draws a misleading zero-width resource bar; absent values remain visibly unavailable.
- **P105 — Release certification:** aligned package, lockfile and metadata to v2.64.0 and registered the new checks in the release gates.

## Verification

Static source certification: P101 (5 checks), P102 (4), P103 (6), P104 (4), P105 (metadata/script groups). P90–P99 regression batch passes.

A successful source/static certification is not equivalent to a production build, a live KCPG route probe, or end-to-end command execution. Dependency restoration and live backend access remain separate release requirements.
