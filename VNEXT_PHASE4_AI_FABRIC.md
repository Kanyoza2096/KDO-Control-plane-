# KDO Command Center vNext — Phase 4 AI Fabric

## Status
Implemented as a frontend convergence slice against the current Command Center contracts.

## Goal
Converge Brain Center, AI Center, AI Profiles and AI Workforce into one operator resource without creating a second AI execution authority.

## Canonical resource
`AI Fabric`

Tabs:
- Overview
- Models (reserved until authoritative read contract exists)
- Agents (reserved until authoritative read contract exists)
- Workers
- Tools & MCP (reserved until authoritative read contract exists)
- Policies
- Runs (reserved until authoritative read contract exists)
- Evidence
- Certification

## Architecture boundary
AI may propose analysis, plans and ActionIntents. The browser does not directly invoke infrastructure providers. Execution continues through:

`AI proposal → ActionIntent → Governance → Authorization → Action Kernel → Connector/Provider → Receipt → Verification → Evidence → Reconciliation`

The UI cannot certify, activate, authorize or execute an AI worker.

## Existing surfaces
The previous Brain Center, AI Center, AI Profiles and AI Workforce pages remain in the project as compatibility surfaces but are hidden from primary navigation and resolve to `AI Fabric` through page aliases.

## Truth policy
The current backend exposes AI profiles and workforce/read-model evidence. Where models, agents, tools/MCP or run rosters are not exposed through an authoritative read contract, the UI reports UNKNOWN/reserved instead of simulated data.

## Mobile
Uses the shared ResourceShell with normal document flow, horizontal tab scrolling only, and touch targets >= 44px.
