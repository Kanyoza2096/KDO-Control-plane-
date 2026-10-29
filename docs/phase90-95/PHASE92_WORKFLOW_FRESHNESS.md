# Phase 92 — Workflow Freshness and Identity

Workflow rows are replaced on each recognized query result, including an empty collection. Rows without a stable backend identity are excluded instead of receiving sequential synthetic IDs. Missing/unknown statuses and telemetry remain explicitly unknown.
