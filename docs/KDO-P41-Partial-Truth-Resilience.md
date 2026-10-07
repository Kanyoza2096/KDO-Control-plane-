# KDO Command Center P41 — Partial-Truth Resilience

## Objective
Prevent the Command Center from presenting a healthy/live system posture when authoritative read sources are partially unavailable.

## Changes
- System Command Center aggregates multiple authoritative read sources conservatively.
- Any unavailable source makes the aggregate posture `DEGRADED` rather than silently preserving `LIVE`.
- With no authoritative sources, posture remains `UNKNOWN` and an explicit evidence warning is shown.
- Health-response presence alone is never interpreted as degradation or health.
- Source availability is exposed per source as `OBSERVED` or `UNAVAILABLE`.
- No command dispatch, authorization, or execution authority was added.

## Invariant
`PARTIAL READ TRUTH != HEALTHY SYSTEM`

## Validation
- P41 partial-truth audit: 9/9 PASS
- Source-integrity smoke checks: PASS
- Python compileall: PASS
- Archive integrity: PASS after packaging
