# Full Command Center Operational Audit — First Pass

**Repository:** `Kanyoza2096/KDO-Control-plane-`  
**Branch:** `codex/command-center-transformation-2026-10-14`  
**Status:** Audit baseline; not a production certification.  
**Safety boundary:** No merge, deployment, live command dispatch, or operational mutation was performed for this audit.

## Executive finding

The frontend is organized around a central lazy page registry and a browser-facing KCPG gateway contract. This repository contains a broad surface (the registry parser finds **103 registered pages**), but the presence of a page or a declared contract status is not evidence that its data is complete or that backend authorization/side effects are verified. The UI is a projector; consequential operations must remain gateway-authorized.

## Confirmed gaps from source inspection

1. **Tasks page contains an empty local task collection.** `src/pages/Tasks/index.tsx` initializes `tasks` as `[]`; its visible "Active Workers" count is derived from that local array. A separate `LiveResourceList` reads `api.getDirectorTasks()`, but the summary/list are not wired to that returned collection. The "Enqueue Task" control explicitly reports that enqueue is not exposed by the backend contract.
2. **Scheduler page contains an empty local schedule collection.** `src/pages/Scheduler/index.tsx` initializes `jobs` as `[]`; the live backend records are rendered separately by `LiveResourceList`. The Schedule Job and Pause/Activate controls report mutations are not exposed; the local toggle is not implemented.
3. **Workforce Operations is only as complete as the read-model shape.** `src/pages/WorkforceOperations/index.tsx` reads workforce from `readModel.sections.workforce.data`, `readModel.sources.workforce`, or `readModel.workforce`, and accepts either `workers` or `worker_roster`. It does not prove pagination, total counts, cursor traversal, or completeness across all runtime sources. Its metric uses `workers.length || 'NOT EXPOSED'`, which conflates an observed empty array (0) with a missing roster. The contract helper also treats a present read model as an observed state even when key roster fields are absent.
4. **Gateway implementation is not verified by the frontend repository alone.** `src/lib/apiClient.ts` sends governed commands to `/commands/{id}` with an idempotency key and workspace/correlation headers; `src/lib/controlPlaneCommands.ts` adds client-side checks and transaction reconciliation. Those are useful controls, but cannot prove the remote gateway enforces authorization, tenant isolation, approval, durable idempotency, audit, or actual outcome verification. The gateway contract is generated from `gateway/contracts/control-plane-command-registry.v1.json`; the actual gateway source/runtime needs to be located and audited separately.
5. **Existing CI is not green.** The last reported CI typecheck failed with 208 TypeScript diagnostics across application files. The source-level Command Center transformation certification passed, but this does not establish a successful build or browser integration.
6. **The main Command Center is not the whole application.** The main page aggregates situation, read-model, health, command registry, workforce execution, workforce bridge, connectors, and diagnostics. This does not by itself create page-level command authority or complete resource inventory.

## Initial page registry inventory

The table is generated from `src/pages/registry.tsx`. Contract labels are the code's declared values, not independently verified runtime guarantees.

| Route ID | Page | Declared contract status |
|---|---|---|
| `system-command-center` | System Command Center | 'authoritative' |
| `system-situation` | System Situation | 'authoritative' |
| `control-plane-convergence` | Control Plane Convergence | 'authoritative' |
| `operational-command-surface` | Operational Command Surface | 'backend-bound' |
| `execution-evidence` | Receipt Propagation | 'backend-bound' |
| `execution-detail` | Execution Detail | 'backend-bound' |
| `execution-ledger` | Execution Ledger | 'backend-bound' |
| `reliability-operations` | Reliability & Operations | 'backend-bound' |
| `reconciliation-desk` | Reconciliation Desk | 'backend-bound' |
| `connector-fabric` | Connector Fabric | 'backend-bound' |
| `dashboard` | Mission Control | getPageContractAlignment('dashboard').status |
| `capabilities` | Capabilities | 'backend-bound' |
| `resource-catalog` | Resource Catalog | 'backend-bound' |
| `capability-test-lab` | Capability Test Lab | 'backend-bound' |
| `failure-recovery-lab` | Failure & Recovery Lab | 'backend-bound' |
| `business-activation` | Business Activation | 'backend-bound' |
| `business-operating-control` | Business Operating Control | 'backend-bound' |
| `sector-platform` | Sector Platform | 'backend-bound' |
| `ai-fabric` | AI Fabric | 'backend-bound' |
| `master-architecture` | Master Architecture | 'authoritative' |
| `platform-boundary` | Platform Boundary | 'authoritative' |
| `claim-provenance` | Claim Provenance | 'authoritative' |
| `evidence-lineage` | Evidence Lineage | 'authoritative' |
| `truth-assembly` | Truth Assembly | 'authoritative' |
| `truth-decision-readiness` | Truth → Decision Readiness | 'authoritative' |
| `decision-context` | Operator Decision Context | 'authoritative' |
| `governance-handoff` | Governance Handoff | 'authoritative' |
| `governance-outcome` | Governance Outcome | 'authoritative' |
| `surface-authority` | Surface Authority | 'authoritative' |
| `ai-control-plane` | AI Control Plane | 'backend-bound' |
| `tool-governance` | Tool Governance | 'backend-bound' |
| `brain` | Brain Center | getPageContractAlignment('brain').status |
| `council` | Council | getPageContractAlignment('council').status |
| `director` | Director | getPageContractAlignment('director').status |
| `workforce` | AI Workforce | getPageContractAlignment('workforce').status |
| `workforce-operations` | Workforce Operations | 'backend-bound' |
| `governance-operations` | Governance Operations | 'backend-bound' |
| `security-governance` | Security & Governance | 'backend-bound' |
| `execution` | Execution | 'backend-bound' |
| `execution-operations` | Execution Operations | 'backend-bound' |
| `intelligence-learning-operations` | Intelligence & Learning | 'backend-bound' |
| `certification-operations` | Certification | 'backend-bound' |
| `promotion-operations` | Capability Promotion | 'backend-bound' |
| `backend-integrity-operations` | Backend Integrity | 'backend-bound' |
| `final-platform-certification` | Final Platform Gate | 'backend-bound' |
| `platform-certification` | Platform Certification | 'backend-bound' |
| `metaengine` | Meta Engine | getPageContractAlignment('metaengine').status |
| `condition` | Condition Engine | getPageContractAlignment('condition').status |
| `aiengine` | AI Center | getPageContractAlignment('aiengine').status |
| `aichat` | AI Chat | getPageContractAlignment('aichat').status |
| `aiprofiles` | AI Profiles | getPageContractAlignment('aiprofiles').status |
| `architecture` | Organism Map | getPageContractAlignment('architecture').status |
| `deployment-topology` | Deployment Topology | 'backend-bound' |
| `circulation` | DFMO / Circulation | getPageContractAlignment('circulation').status |
| `fleet-intelligence` | Fleet Intelligence | 'backend-bound' |
| `pulse` | Pulse | getPageContractAlignment('pulse').status |
| `heartbeat` | Heartbeat | getPageContractAlignment('heartbeat').status |
| `events` | Events | getPageContractAlignment('events').status |
| `workflows` | Workflows | getPageContractAlignment('workflows').status |
| `workflowruns` | Workflow Runs | getPageContractAlignment('workflowruns').status |
| `posts` | Posts | getPageContractAlignment('posts').status |
| `dataflow` | Data Flow | getPageContractAlignment('dataflow').status |
| `reflexes` | Reflexes | getPageContractAlignment('reflexes').status |
| `dreams` | Dreams | getPageContractAlignment('dreams').status |
| `incident` | Incidents | getPageContractAlignment('incident').status |
| `guardian` | Guardian | getPageContractAlignment('guardian').status |
| `livelogs` | Live Logs / Traces | getPageContractAlignment('livelogs').status |
| `traces` | Traces | getPageContractAlignment('traces').status |
| `monitoring` | Monitoring | getPageContractAlignment('monitoring').status |
| `prometheus` | Prometheus | getPageContractAlignment('prometheus').status |
| `predictions` | Predictions / Experiments | getPageContractAlignment('predictions').status |
| `analytics` | Analytics | getPageContractAlignment('analytics').status |
| `apianalytics` | API Analytics | getPageContractAlignment('apianalytics').status |
| `tasks` | Tasks | getPageContractAlignment('tasks').status |
| `scheduler` | Scheduler | getPageContractAlignment('scheduler').status |
| `autonomous` | Autonomy | getPageContractAlignment('autonomous').status |
| `security` | Security | getPageContractAlignment('security').status |
| `audit` | Audit | getPageContractAlignment('audit').status |
| `settings` | Settings | getPageContractAlignment('settings').status |
| `workspaces` | Workspaces | getPageContractAlignment('workspaces').status |
| `users` | Users | getPageContractAlignment('users').status |
| `tenants` | Tenants | getPageContractAlignment('tenants').status |
| `apimanager` | API Keys | getPageContractAlignment('apimanager').status |
| `brands` | Brands | getPageContractAlignment('brands').status |
| `integrations` | Plugins / Integrations | getPageContractAlignment('integrations').status |
| `social` | Social Accounts | getPageContractAlignment('social').status |
| `notifications` | Notifications | getPageContractAlignment('notifications').status |
| `messenger` | Messenger | getPageContractAlignment('messenger').status |
| `knowledge` | Knowledge Base | getPageContractAlignment('knowledge').status |
| `features` | Features | getPageContractAlignment('features').status |
| `competitors` | Competitors | getPageContractAlignment('competitors').status |
| `quality` | Content Quality | getPageContractAlignment('quality').status |
| `content` | Content Engine | getPageContractAlignment('content').status |
| `github` | GitHub | getPageContractAlignment('github').status |
| `rules` | Rule Builder | getPageContractAlignment('rules').status |
| `switch` | Universal Switch | getPageContractAlignment('switch').status |
| `email` | Email Service | getPageContractAlignment('email').status |
| `pdf` | PDF Merger | getPageContractAlignment('pdf').status |
| `payload` | Payload Inspector | getPageContractAlignment('payload').status |
| `marketplace` | Marketplace | getPageContractAlignment('marketplace').status |
| `mis` | MIS Manager | getPageContractAlignment('mis').status |
| `community` | Community Council | getPageContractAlignment('community').status |
| `servicedetail` | Service Detail | getPageContractAlignment('servicedetail').status |

## Authority review — initial classification

| Boundary | Evidence found | What remains unproven |
|---|---|---|
| Session | App loads and refreshes `/auth/session`; 401 clears local credential projection | Live gateway behavior and session revocation tests |
| Workspace context | API client sends `X-Workspace-ID`; selected methods require workspace context | Server-side tenant isolation and cross-tenant negative tests |
| Command registry | Generated frontend registry; live gateway advertisement is checked before dispatch | Registry parity against deployed gateway; unsupported/stale command behavior |
| Risk / role / scope | Client-side risk, role, scope, autonomy, and guardian checks exist | All checks repeated authoritatively server-side for every command |
| Idempotency | Dispatch includes `Idempotency-Key` | Durable server-side deduplication under concurrent/retried requests |
| Approval | Approval endpoint and UI flow exist | Approval separation-of-duties and approval binding enforced server-side |
| Execution outcome | Transaction/event reconciliation helpers exist | Every consequential action tied to durable receipt and independently verified postcondition |
| Audit | Audit-related pages and APIs exist | Append-only completeness, tamper resistance, and every action linked to actor/policy/correlation/outcome |
| Inventory | Workforce read-model supports several candidate shapes | Exhaustive source union, total count, pagination/cursor semantics, stale/deleted workers, all agents/models/runs |
| Deployment | Frontend can be deployed separately | No deployment authorized by this audit |

## Required canonical inventory contract

Before expanding worker/agent UI, agree on a gateway-owned paginated contract. The frontend must not silently cap or truncate results. At minimum:

- `items[]`: stable ID, kind (worker/agent/model/service), display name, runtime/provider, version, lifecycle status, health/heartbeat and observed-at timestamp, workspace/tenant ownership, labels/tags, capabilities, dependency references, current assignment/run, resource/capacity fields when available, last error, and source provenance.
- `page` or cursor: opaque next cursor, server-reported total when known, page size, and whether the source is complete or partial.
- `coverage`: source name, last successful observation, freshness, status, unavailable reason, and whether the source supports full enumeration.
- `detail`: entity-specific capabilities and configuration, desired-vs-actual state, dependency graph, execution history, logs/events/trace links, command permissions, receipts, and verified postconditions.
- Missing values remain `UNKNOWN` / `NOT EXPOSED`; observed zero remains `0`. Partial and stale sources must be explicitly marked.

## Phased implementation and acceptance gates

### Phase 0 — Complete the audit and locate the authoritative gateway
- Inventory all page data fetches, list components, filtering/slicing, mutation handlers, command IDs, and contract gaps.
- Locate the gateway repository and deployed contract/version. Do not infer gateway implementation from generated frontend metadata.
- **Gate:** every registered page has a source map, capability status, and test plan; every command maps to a server handler or an explicit unsupported result.

### Phase 1 — Worker/agent completeness
- Trace every source feeding workforce execution, bridge, and read model; verify the real response schema, pagination, total count, filtering, and any API limits.
- Fix the local-empty-array/summary disconnect in Tasks and the zero-vs-missing conflation in Workforce Operations.
- Add server-backed search, filters, pagination, and entity detail only against verified endpoint contracts.
- **Gate:** returned IDs and total counts reconcile with the gateway; no unexplained truncation; unknown/partial sources are explicit; tests cover 0, 1, 2, >page-size, next cursor, source failure, stale source, and duplicate IDs.

### Phase 2 — Page-by-page capability matrix
- For each route, record read sources, freshness/provenance, mutation controls, command IDs, required scopes/roles, backend handler, audit receipt, and independent verification.
- Replace inert-looking controls with real governed controls only where supported; otherwise label them unsupported with the actual reason.
- **Gate:** no control claims an action occurred from HTTP success alone; every consequential command has a denial test and a verified-outcome test.

### Phase 3 — Backend-authoritative governance
- Verify authentication, tenant/workspace authorization, scope/role enforcement, policy/risk checks, approval separation, idempotency, concurrency control, durable execution records, audit, postcondition verification, and safe recovery/rollback.
- **Gate:** server-side negative tests for viewer/operator/admin/owner and cross-workspace access; concurrent duplicate dispatch test; approval and denial tests; execution uncertainty and recovery tests.

### Phase 4 — Full application release certification
- Run source contracts, typecheck, build, unit/integration/browser tests, and runtime gateway contract tests. Separate baseline failures from new regressions.
- **Gate:** green build and required tests; reviewed capability matrix; explicit owner approval before merge or deployment.

## Immediate next files to inspect

- `src/pages/registry.tsx` — route universe and declared contract status
- `src/lib/apiClient.ts` — all client API endpoints and mutation transport
- `src/lib/controlPlaneCommands.ts` and `src/lib/generatedControlCommands.ts` — frontend command policy and registry
- `src/pages/WorkforceOperations/index.tsx` and `src/contracts/workforceOperations.ts` — workforce source shape and truth classification
- `src/pages/Tasks/index.tsx` and `src/pages/Scheduler/index.tsx` — concrete empty-state / inert mutation gaps
- `gateway/contracts/control-plane-command-registry.v1.json` and the actual gateway handlers — must be found in the authoritative gateway repository before claiming full authority

## Current PR / release posture

PR #2 remains a draft. This audit does not merge it, deploy it, alter Cloudflare Pages settings, or dispatch any operational command.


## Phase 1 implementation update — workforce inventory visibility

The first targeted implementation is now committed on the draft PR branch:

- `src/pages/Tasks/index.tsx` now loads backend task records into the primary task list instead of deriving a worker count from an empty local placeholder. The page explicitly distinguishes task records from worker inventory and exposes the raw task record for inspection.
- `src/pages/WorkforceOperations/index.tsx` now supports search across the fields returned for each worker, status filtering, expandable full backend records, and display of backend total/completeness metadata when the read model supplies it.
- An observed empty worker roster is displayed as **0**, while a missing roster is **NOT EXPOSED**. The UI does not claim that the returned roster is complete merely because rows are present.
- `scripts/command-center-transformation-certify.mjs` now checks these workforce visibility invariants.

### Phase 1 acceptance status

| Gate | Status | Evidence / limitation |
|---|---|---|
| Search and filter all rows in the received roster | Source assertion added; CI result pending | This filters the current response only; backend pagination/cursor traversal is not yet established. |
| Preserve worker detail fields | Source assertion added; CI result pending | Expandable raw record retains all fields the API actually returns. |
| Empty versus missing roster | Source assertion added; CI result pending | Missing roster and explicit empty array are now distinct. |
| Authoritative total and completeness | Conditional display implemented | Values are shown only if the backend read model supplies metadata; completeness is **NOT PROVEN** otherwise. |
| Runtime-wide inventory completeness | **BLOCKED / NOT PROVEN** | The frontend contract currently does not establish an authoritative all-source inventory endpoint, cursor contract, or reconciled total. |
| Governed worker actions | **NOT IMPLEMENTED / NOT VERIFIED** | No new start/stop/retry controls were added without a verified gateway command contract and server-side authorization evidence. |

This is a partial implementation, not the final workforce gate. The next required work is to identify the authoritative gateway repository/service, document its inventory and command contracts, and test server-side authorization, idempotency, audit, and verified outcomes before exposing consequential controls.


## Gateway repository audit — command authority boundary

**Gateway repository:** `Kanyoza2096/KCPG-Gateway`, branch `kcpg-gateway`.

### Confirmed from gateway source

- `src/routes/commands.js` exposes an allowlisted command registry and sends POST requests through `executeCommand`.
- `src/services/commandPolicy.js` performs server-side principal, minimum-role, required-scope, workspace authorization, transaction creation, idempotency lookup, upstream dispatch and outcome-state handling.
- `src/services/commandTransaction.js` persists transactions to Redis when required/available and otherwise has a process-local in-memory fallback in non-production. Production configuration is intended to require durable Redis.
- `src/routes/controlPlane.js` exposes a desired-state resource API (`GET /state/:kind/:id`, `PUT /state/:kind/:id/spec`, and reconciliation reads). A desired-state write is not proof that the controller actually converged; observed state and provenance remain separate.
- `src/routes/bff.js` is an explicit allowlist BFF with workspace checks and broad operator `control.write` gating for mutations, plus an owner-only list for sensitive mutation prefixes. This generic surface must be reviewed route-by-route before presenting every upstream mutation as equally governed.
- The command registry currently contains only three entries in `src/contracts/commands.js`: `autonomy.pause`, `publish.dry_run`, and `director.hands`. These are not a full worker/agent lifecycle command set.

### Consequence

The gateway has a real governance foundation, but **the exposed governed-command allowlist is not broad enough to substantiate full operational authority over every worker, agent, schedule, workflow, model, connector, or service**. We should not create pretend start/stop/retry buttons or silently route around the allowlist. Each additional command must be grounded in a real upstream capability and defined with resource/workspace scope, minimum role, required scopes, risk, idempotency, expected event/result, verification mode, timeout/uncertainty handling, and tests for denied as well as successful paths.

### Next backend acceptance gates

1. Inventory actual Python-core endpoints and data schemas for workers/agents, schedules, jobs, workflows, services, models, connectors and executions.
2. For each resource type, define canonical list/detail contracts with pagination/cursor, authoritative total, source provenance, observed timestamp and completeness semantics.
3. Map each supported operation to an allowlisted gateway command; reject UI-only operations and ungoverned direct BFF mutations for high-risk lifecycle actions.
4. Add tests for viewer/operator/owner boundaries, missing scopes, workspace spoofing, conflicting workspace headers/body/query, idempotency replay, duplicate concurrent dispatch, upstream timeout/uncertain result, verification event matching, and audit evidence.
5. Prove all gates in CI before marking any domain operationally authoritative.


## Phase 1 follow-up — inventory endpoint trace and backend source blocker

**Evidence checked:** frontend `src/lib/apiClient.ts`, workforce snapshot contract `src/contracts/workforceOperations.ts`, gateway `src/routes/commands.js`, `src/routes/bff.js`, `src/routes/controlPlane.js`, and `src/contracts/commands.js`.

### Actual workforce read path

The Workforce Operations page obtains three independent read attempts through `getWorkforceOperationsSources()`:

- `GET /runtime/workforce-execution`
- `GET /runtime/autonomous-workforce-bridge`
- `GET /command-center/read-model`

The client uses `Promise.allSettled` and converts failed sources to `null`. This is useful for partial availability, but the current snapshot contract does **not** establish a canonical inventory API, a cursor/page token, a server-authoritative total, cross-source deduplication, or an all-source completeness proof. The UI can search/filter the workers returned by the read model; it cannot claim it has enumerated every worker/agent in the system.

The frontend API client also exposes `GET /ai-control-plane/snapshot` and `GET /ai-control-plane/kind/:kind?limit=...`. The latter clamps the requested limit to 1–500. This is a bounded read, not proof of complete enumeration: no cursor is exposed by this client method, and the returned contract must be inspected before treating its results as a full roster.

### Core-service location status

The accessible repository search identified `Kanyoza2096/Kanyoza-systems-Bot` and `Kanyoza2096/Kanyoza-systems-Bot-v5`, but their default-branch README files only identify the project name and do not document a running API, route map, or endpoint schemas. Repository code search did not locate an authoritative worker inventory route in those candidates. This is **not** proof that no such service exists; it means the actual Python core/runtime source and deployed version remain unverified from the evidence currently located.

### Updated acceptance gate — no inventory completeness claim yet

| Test / invariant | Required pass condition | Current status |
|---|---|---|
| Canonical list endpoint | A documented gateway endpoint returns stable IDs and typed resource kinds | **BLOCKED** — not identified |
| Pagination | Cursor/page traversal reaches the end without silent cap or skipped records | **BLOCKED** — no verified cursor contract |
| Count reconciliation | Server total equals distinct IDs enumerated, with explicit partial-source semantics | **BLOCKED** — no authoritative total contract |
| Multi-source deduplication | Stable identity and precedence rules prevent duplicate worker/agent rows | **BLOCKED** — no identity contract |
| Freshness | Every source includes observed-at and freshness/staleness state | **PARTIAL** — timestamp candidates exist, but source-level guarantees are not established |
| Empty vs missing | Empty array is 0; missing/unavailable source is NOT EXPOSED/UNAVAILABLE | **IMPLEMENTED IN UI / SOURCE CERTIFICATION** |
| Search and status filter | Filtering applies to every record in the received set without dropping detail fields | **IMPLEMENTED FOR RECEIVED SET**; not runtime-wide completeness |
| Action authority | Every lifecycle mutation maps to a server-allowlisted command with role/scope/risk/idempotency/audit and outcome verification | **BLOCKED** — current command registry has three commands only |
| Release evidence | Typecheck, build and relevant integration tests pass on the same commit | **BLOCKED** — latest reported typecheck failed; downstream sequential jobs were skipped |

### Next implementation decision

Do not add a frontend-only pagination control, invent a total count, infer an agent from a task, or route lifecycle mutations directly through the generic BFF to simulate authority. First locate the deployed Python core repository/service and its version, then add or verify a canonical gateway-owned inventory contract. If that source cannot be located, the UI must continue to label system-wide completeness **NOT PROVEN**.
