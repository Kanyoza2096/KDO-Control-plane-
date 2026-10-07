# KDO Phase 39 — Investigation Workspace

## Scope
Frontend only. Gateway/backend remains an external contract.

## Implemented
- Added a global investigation workspace with persistent contextual target.
- Added investigation tabs: Overview, Timeline, Evidence, Metrics, Logs, Traces, Decisions, Commands.
- Added explicit UNKNOWN states whenever investigation-scoped backend evidence is not present.
- Added command evidence from existing frontend command telemetry without fabricating lifecycle state.
- Added contextual investigation entry point from the Operator Inspector.
- Added keyboard shortcut `Ctrl/Cmd + Shift + E`.
- Added modal focus behavior, Escape handling, accessible labels, responsive navigation and reduced-motion behavior.
- Reused existing frontend state and page registry; no new API path and no backend changes.

## Design principle
The investigation surface is a context-preserving operator environment. It does not synthesize incidents, timelines, metrics, logs, traces, decisions, or command outcomes. Missing evidence remains UNKNOWN.

## Verification status
Source-level implementation completed. Production TypeScript/build verification requires the project's dependency installation to be available; no build pass is claimed without it.
