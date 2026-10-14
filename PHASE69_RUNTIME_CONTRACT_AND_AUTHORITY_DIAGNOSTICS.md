# Phase 69 — Runtime Contract and Authority Diagnostics

Phase 69 adds a read-only runtime diagnostic contract behind KCPG.

## Purpose

Static route matching proves that paths agree. It does not prove that the deployed gateway can reach the deployed organism. The new endpoint probes a small set of critical upstream routes through KCPG and returns status/latency/schema-shape metadata without exposing raw upstream payloads.

## Contract

`GET /api/v1/command-center/diagnostics`

Probes:
- `/system/health`
- `/organism/vitals`
- `/dashboard/live`
- `/services`

The result distinguishes `LIVE`, `DEGRADED`, and `UNKNOWN`. Organism reachability is reported separately from overall gateway reachability.

This endpoint is diagnostic only. It never grants authority, bypasses Guardian, or treats HTTP success as proof of organism health. Command readiness remains governed by the Phase 68 authority state machine and explicit organism health evidence.
