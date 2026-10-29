# KDO Command Center P14 — Page Reality Audit

## Purpose

Classify existing Command Center pages by whether their displayed operational state is authoritative, backend-bound, partially bound, or merely UI configuration. The audit prevents polished UI from being mistaken for production truth.

## Findings

### Confirmed backend-bound / honest empty-state patterns

- **Meta Engine** — queries backend status, engines, incidents, diagnoses, and dependency graph. Keep as a useful operational view; converge its presentation into the canonical Meta/Platform resource rather than deleting it.
- **Knowledge Base** — queries backend knowledge records and uses explicit non-simulated empty states. Keep and improve; it is a real domain surface.
- **Brands** — queries the workspace-scoped backend registry and creates through a governed command. Keep as a real sector/domain surface.
- **Posts** — uses backend post/brand data and governed mutation paths. Keep; improve backend-contract visibility.
- **Director** — backend status/tasks/briefing/diagnostics/capabilities plus governed control desk. Keep as an operator view; do not let it become a second authority.
- **Analytics** — explicitly states that data is backend-derived and rejects synthetic KPI placeholders. Keep.
- **Business Activation** — stateful activation workflow; requires continued backend evidence review and must not visually imply completion without authoritative readiness evidence.

### Confirmed risk / correction made in P14

- **Dreams** contained hardcoded operational-looking defaults: `142` cycles, `12 minutes ago`, and `18.4 GB`. Those values could be mistaken for live platform state. P14 removes the defaults and renders unknown/backend-unavailable state until the backend supplies the values.

### Requires deeper review

- **AI Engine** — inference controls contain UI defaults for model and generation parameters. These are configuration defaults, not claimed telemetry, but the selected model should eventually be validated against an authoritative model/provider registry.
- **Community Council** — backend history is used, but proposal state is locally accumulated. The next hardening pass should replace local append semantics with a server-state projection and explicit duplicate protection.
- **AIBrain / Dreams / AI Engine** — these are useful concepts but should remain views into AI Fabric, not independent intelligence authorities.
- **Meta Engine / Director / Autonomous Loop / Council** — retain domain value but converge as specialized views; no independent execution or policy authority.

## P14 rules

1. Never invent live metrics when the backend has not supplied them.
2. Empty backend data must remain visibly empty/unknown.
3. UI defaults must be distinguishable from observed runtime state.
4. Consequential mutations must use existing governed command paths.
5. Canonical resources own truth; legacy pages become views, not new authorities.
6. A polished screen is not certification evidence.

## Next audit targets

- Identify remaining hardcoded runtime-looking values across all page directories.
- Identify pages with local state that can drift from server state.
- Identify simulated charts/telemetry and replace with honest backend-bound states.
- Verify every consequential button against a real governed command contract.
- Produce a page disposition matrix: KEEP / CONVERGE / REAL-BIND / DEPRECATE / REMOVE.
