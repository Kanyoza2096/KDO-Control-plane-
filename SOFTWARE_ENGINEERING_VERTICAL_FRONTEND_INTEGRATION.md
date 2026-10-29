# KDO AI Software Engineering Vertical — Frontend Integration

## What changed

- Added `src/pages/SoftwareEngineering/index.tsx`, a native KDO Control Plane workspace for submitting engineering tasks, browsing persisted tasks, inspecting task detail and revision, reviewing event history, viewing reported capability/runtime status, and issuing revision-bound approve/reject requests.
- Registered `software-engineering` in `src/pages/registry.tsx` under Operations and added a matching navigation icon in `src/components/layout/Sidebar.tsx`.
- Added typed entry points in `src/lib/apiClient.ts` for the engineering console API. All requests use the existing authenticated KCPG transport, workspace header, correlation ID, and gateway-only endpoint policy.
- The UI renders only API-returned task/event/runtime data. It does not generate sample tasks, pretend agents are running, or treat a missing endpoint/provider as healthy.

## API contract expected through KCPG

The frontend calls these paths relative to the configured KCPG REST base (normally `/api/v1`):

- `GET /engineering/console/capabilities`
- `GET /engineering/console/tasks?limit=50`
- `POST /engineering/console/tasks`
- `GET /engineering/console/tasks/{task_id}`
- `GET /engineering/console/tasks/{task_id}/events?after_sequence=0&limit=200`
- `POST /engineering/console/tasks/{task_id}/decision`

These align with the backend routes in `routes/kdo_engineering_console.py` from the Phase 16.8 backend package. The backend's `kdo_engineering_console_provider` must be wired to the authoritative task repository, dynamic engineering workflow, durable event store, and governed approval path. KCPG must also expose/forward the routes while preserving the authenticated identity and workspace scope. This frontend repository does not contain the separate KCPG gateway implementation, so gateway forwarding cannot be verified or changed here.

## Safety and truthful status

- The browser uses the existing Control Plane API client; it does not call the private backend directly.
- Task approval is submitted with the current task revision and remains subject to backend authorization and policy checks.
- A UI/API response does not certify live dynamic agent execution, a secured sandbox, PostgreSQL durability, or production readiness.
- Polling is five-second HTTP refresh, not WebSocket/SSE streaming.

## Validation status

Static source checks are included in the delivery process. A full Vite/TypeScript build could not be completed in this environment because `npm ci` did not finish within the available execution window. No live KCPG gateway or backend was available for end-to-end verification.


## Phase 16.9 provider connection notes

The backend now includes an explicit PostgreSQL console provider configured only by `KDO_ENGINEERING_DATABASE_URL`. Apply migrations 138-142 through the normal migration process; migration 142 creates the persisted console event store. When no dedicated DSN is set, API calls fail closed with HTTP 503 rather than using local/demo state.

Phase 16.11 adds an optional proposal-only planner using KDO’s existing `LLMGateway.complete_structured` interface. When the provider attaches that gateway adapter, it reports `dynamic_agent_planning: true`; this means the planner is configured, not that an agent has executed a task. The generated plan must be inspected, edited if needed, submitted, and independently reviewed. Sandbox execution and automatic repair remain false until the governed isolated worker is connected. The console does not claim a worker has run. The KCPG gateway integration is supplied in `KCPG-Gateway-KDO` Phase 71. It exposes authenticated `/api/v1/engineering/console/*` routes, validates workspace scope, and signs the actor/workspace context for the Python backend. Configure the same `KCPG_CONTEXT_SIGNING_SECRET` in KCPG and the backend; never expose it to the frontend.


Gateway integration status: explicit KCPG routes and signed actor/workspace context have been added in Phase 71. Runtime verification still requires deployment configuration and live backend/database checks.
