# Phase 66 — Frontend Route Contract

KDO now has a canonical `getCommandCenterSituation()` client for the ICC/Organism Map read model.

Canonical browser path:

`GET /api/v1/command-center/situation`

The gateway returns `CommandCenterSituation/v1` with:
- global state (`LIVE`, `DEGRADED`, `UNKNOWN`)
- workspace identity
- successful/failed source counts
- critical source failures
- per-source upstream path and status
- per-source latency and payload

The frontend must not infer organism health from a successful websocket connection. Transport, authentication, authorization, telemetry freshness, organism reachability, and command readiness remain separate facts.

The Organism Map now projects topology/services from this read model rather than independently polling both endpoints.
