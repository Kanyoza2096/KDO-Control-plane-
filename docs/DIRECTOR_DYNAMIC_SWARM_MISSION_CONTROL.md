# Director Dynamic Swarm — Mission Control Integration

## Scope
The Director workspace adds a dynamic specialist swarm panel to the existing native mission runtime. It does not create a second orchestration service or execution surface.

## Backend contract
- Read mission state through the existing workspace-scoped `GET /missions/{mission_id}/orchestration/timeline` endpoint. The response's `agents` map is the authoritative roster and lifecycle state.
- Request assessment through `POST /missions/{mission_id}/orchestration/swarm/assess` with `task_ids`, `idempotency_prefix`, and `correlation_id`.
- Execute a registered advisory specialist through `POST /missions/{mission_id}/orchestration/agents/{agent_id}/execute` with `objective`, `inputs`, `idempotency_prefix`, `correlation_id`, and bounded `timeout_seconds`.
- All requests use the existing authenticated API client and dedicated Director proxy. Workspace identity comes from the authenticated KCPG request context; the browser does not select workspace authority.

## Operator experience
- The operator explicitly requests a Director assessment for the selected mission task.
- The assessment displays complexity, rationale, spawned/deferred specialists, and the persisted roster.
- Only agents in the authoritative `spawned` state expose the explicit “Run advisory specialist” control.
- The mission timeline polling refreshes agent lifecycle and persisted contribution summaries after assessment/execution.
- Backend follow-up waves can appear in the same persisted roster; newly spawned follow-up agents are not automatically executed.

## Governance invariants
- Collaboration and specialist contributions are advisory only.
- The UI does not admit missions, approve canonical tasks, or grant external-action authority.
- Publishing, payments, email, social posting, and other consequential actions remain outside specialist execution and require their separate governed command flow.
- Missing timeline data remains an unavailable/unknown state; the UI does not fabricate progress.

## Verification
Run `npm run test:director-swarm-ui` for static frontend/backend contract alignment checks, including the Phase 154 operator-gated collaboration recovery contract, then `npm run lint` and `npm run build` in CI.
