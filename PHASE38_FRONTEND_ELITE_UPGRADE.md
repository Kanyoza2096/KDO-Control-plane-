# KDO Phase 38 — Operator Inspector & Contextual Workspace

## Scope
Frontend only. The gateway/backend remains an external contract.

## Implemented
- Added a persistent Operator Inspector as a global contextual workspace surface.
- Added current page and control-plane level context.
- Added workspace and local operator-role visibility.
- Added explicit authority, realtime, credential, and synchronization signals.
- Added latest governed-command visibility without inventing command state.
- Added keyboard shortcut reference and Ctrl/Cmd+Shift+I toggle.
- Added compact navigation into the five control-plane levels.
- Added focus-visible accessibility treatment and reduced-motion safeguards.
- Added an Operator Inspector action to the global command palette.

## Design invariant
The inspector never manufactures operational telemetry. Missing or non-authoritative state remains explicitly unknown.

## Next phase
The next frontend phase should introduce a typed investigation context model so incidents, services, agents, traces, and commands can be opened into this inspector with evidence tabs and contextual actions.
