# KDO Command Center — Elite Integration Remediation Audit

Status: review evidence. This document does not authorize a merge or a deployment.

- Base branch: `KDO` at `1260b398ce2bfbe53aeb47e06ef095c23d445527`
- Integration branch: `integration/elite-phase1-5` (PR #200, draft)
- Audited starting head: `50ff421456b7425345f1f5505d27fb446553b00e`
- Final hardening head: recorded in PR #200 after the hardening commit is pushed
- Scope: remediation and integration hardening after PRs #195–#199

## 1. Reconciled PR state

The following state was read from the GitHub API on 2026-12-08. No PR was merged or closed.

| PR | State | Head | Base | Purpose |
| --- | --- | --- | --- | --- |
| #195 | open, ready | `audit/forensic-route-inventory@0dd353ba` | `KDO@1260b398` | Forensic route inventory, capability map, phased plan |
| #196 | open, ready | `feat/elite-shell-phase1@d77d1c1d` | `KDO@1260b398` | Shell route truth, token layer, navigation consolidation |
| #197 | open, ready | `feat/elite-command-intake@9a6f1155` | `KDO@1260b398` | Governed command intake with admission gates |
| #198 | open, ready | `feat/elite-mission-control@5cac148d` | `KDO@1260b398` | Authoritative timeline, organism graph, Director link |
| #199 | open, ready | `feat/elite-organism-intelligence@76475b4f` | `KDO@1260b398` | Verified readiness intelligence surface |
| #200 | open, draft | `integration/elite-phase1-5@50ff4214` | `KDO@1260b398` | Integration of #195–#199 plus truth-semantics remediation |

#196, #197 and #199 overlap `Sidebar.tsx`, `registry.tsx` and `pageContractAlignment.ts`. The integration branch resolves them semantically: one route entry per page, no duplicate aliases, and one contract row per page. The older PRs remain open and are not superseded automatically.

## 2. Route inventory and classification basis

`audit/route-inventory.json` freezes 117 baseline routes at `1260b398`:

| Classification | Count |
| --- | --- |
| REAL | 47 |
| PARTIAL | 33 |
| STUB | 21 |
| DUPLICATE | 16 |
| **Total** | **117** |

Two post-audit routes are recorded separately and are not folded into the frozen baseline:

- `command-intake` — PR #197, `feat/elite-command-intake`
- `organism-intelligence` — PR #199, `feat/elite-organism-intelligence`

Current registry totals: **119 routes**, **51 aliases**, **103 canonical + 16 legacy**. Registry contract posture: **15 authoritative**, **96 backend-bound**, **4 local-tool**, **4 unbound**, **0 legacy-mutation**. The separate alignment metadata covers **65 routes**: 2 authoritative, 61 backend-bound, 2 local-tool, 0 unbound, 0 legacy-mutation. The 65 alignment records are a subset of the 119 registered routes, not a count of all routes.

Important limit: a route registry, alias map or manually authored contract row does **not** prove a backend endpoint is live. These classifications describe the intended contract posture. Live gateway advertisement, authorization, tenant/workspace isolation and endpoint behaviour are checked at runtime by the governed surfaces and must remain UNKNOWN or UNAVAILABLE when evidence is absent.

## 3. Remediation delivered in this hardening pass

### A. Mission Timeline truth states

Files: `src/components/mission/MissionTimeline.tsx`, `src/lib/missionContext.ts`.

- Explicit `LOADING`, confirmed `EMPTY`, `UNAVAILABLE`, `ERROR`, `STALE` and `UNKNOWN` source states. Loading never renders as an empty feed or a healthy state.
- While any source is loading, counts render as `…` and the footer says `event count pending` instead of `0 observed event(s)`.
- `parseMissionTimestamp` validates timestamps. Invalid or missing timestamps render `TIME UNKNOWN` and sort after dated events.
- The timeline is projected from the shared `buildMissionContext` contract, not a second mission state. Identifiers, provenance, source path, lifecycle, timestamps and evidence links appear only when supplied.
- `statusTone` reserves green for `verified` and `healthy`. `completed` and `active` are cyan (activity, not proof of health); `pending`, `executing` and `queued` are amber; failed, denied, blocked, cancelled and unhealthy states are rose; unknown states are restrained grey.
- Director conversation transcript is explicitly `UNAVAILABLE`. The panel documents the missing read contract: `GET /director/conversations/{conversation_id}/messages`, workspace-scoped read-only authorization, and message fields `message_id`, `mission_id`, `role`, `content`, `created_at`, `provenance`. No transcript or mission state is fabricated.

### B. Organism Intelligence workspace and freshness semantics

File: `src/pages/OrganismIntelligence/index.tsx`, `src/lib/organismReadiness.ts`.

- Every request is scoped to the authoritative workspace/session. A workspace change invalidates old observations immediately, shows loading, and ignores out-of-order responses from the previous workspace.
- Overlapping polling is guarded; a new read cannot start while the previous read is unresolved.
- Each source fails independently. A partial endpoint failure marks only that organism UNKNOWN/UNAVAILABLE and does not overwrite other observations or promote the whole surface to healthy.
- States derive only from explicit backend evidence. Missing or unrecognized readiness stays `UNKNOWN`. `CONFIGURED` is not `READY`.
- Hardcoded dependency lists are labelled **Static architecture metadata · declared dependencies**. They are not presented as live topology and carry no provenance claim.

### C. Command Intake honesty and fail-closed preview

Files: `src/pages/CommandIntake/index.tsx`, `src/lib/commandIntake.ts`.

- The matching surface is described as deterministic interpretation over the governed command registry. It is not marketed as a general conversational agent.
- Preview evaluates the same predicates as governed dispatch: relevant role, scopes, workspace, live gateway command advertisement, lifecycle/evidence, risk and policy. Missing safety-critical gateway metadata is UNKNOWN and fails closed.
- Preview never dispatches and never claims `ADMITTED`. The interface separates `UNDERSTAND → PREVIEW → ADMIT → EXECUTE → VERIFY`.
- Actual dispatch continues through the existing governed command pipeline. No direct API mutation or bypass was added.
- Cancellation gates are explicit; cancellation is not presented as success or completion.

### D. Shared Director mission context

Files: `src/lib/missionContext.ts`, `src/components/mission/DirectorMissionContextView.tsx`, `src/pages/Dashboard/index.tsx`, `src/pages/Director/DirectorWorkspace.tsx`, `scripts/phase166-director-mission-context-certify.mjs`.

- Timeline, Director conversation context and organism graph consume one authoritative mission-context projection from `buildMissionContext`.
- The Director page consumes the shared mission context directly. A dedicated **Mission context** tab feeds `buildMissionContext` from the same situation, Director tasks, mission index and mission graph sources, and renders the shared timeline summary, organism/mission graph and transcript contract. There is no second mission-state builder.
- The Director surface links to the authoritative Director page and shows the exact missing transcript contract: `GET /director/conversations/{conversation_id}/messages`, workspace-scoped read-only authorization, and fields `message_id`, `mission_id`, `role`, `content`, `created_at`, `provenance`.
- The conversation transcript is marked `UNAVAILABLE`. No transcript, message array or frontend-fabricated conversation is rendered.
- `test:p166` passes 14 checks covering the single builder, shared timeline/graph projection, Director-page tab wiring, the exact missing contract and the absence of fabricated messages.

### E. Shell, navigation and route contract integration

Files: `src/pages/registry.tsx`, `src/components/Sidebar.tsx`, `src/lib/pageContractAlignment.ts`, `src/styles/kdo-tokens.css`, `src/styles/kdo-shell.css`.

- 119 routes and 51 aliases resolve without duplicate IDs. Shell truth posture is wired to the registry.
- Engineering repository-binding UI and the existing Engineering console remain present. `test:engineering-repository-binding` and `test:engineering-workspace-ux` pass.
- `settings` alignment metadata was corrected from the stale placeholder `example` to the observed `getSystemHealth` and `switchWorkspace` calls.

### F. Visual benchmark and design-system layer

Files: `docs/visual-benchmark-report.md`, `docs/kdo-design-system-spec.md`, `docs/screen-redesign-map.md`, `src/components/ui/StatusPill.tsx`, `src/styles/kdo-tokens.css`.

- Verified official repositories and licences for Backstage, Coolify, Grafana, Langfuse, Temporal Web UI, Windmill, n8n and OpenHands. The report records the exact licence terms, including the non-OSI n8n Sustainable Use License and the mixed AGPL/proprietary Windmill terms.
- Added a design-system specification covering tokens, typography, spacing, surfaces, status semantics, chart/table/timeline patterns, accessibility and responsive rules.
- Added a route-by-route redesign map covering all 119 registered routes plus the modules without a dedicated route: Campaigns, Memory, Health, OODA, Swarm Runtime and agent/workforce records.
- Added a shared `StatusPill` primitive so mission, Director and graph status use one semantic mapping and one accessible markup path.
- Added chart, table and timeline tokens. No third-party code, assets, logos or enterprise features were copied.

### G. Scheduler truth and activity language

Files: `src/pages/Scheduler/index.tsx`, `src/components/scheduler/BrandSchedulerCard.tsx`, `src/components/scheduler/SchedulerTimeline.tsx`, `scripts/phase164-scheduler-truth-certify.mjs`.

- Added an explicit `LOADING` / `ERROR` / `UNAVAILABLE` / `STALE` / `OBSERVED` state and a source strip with `GET /schedule`, workspace, observation time and state.
- Replaced `READY` with `OBSERVED`. A successful read is an observation, not a readiness claim.
- Replaced the universal “trigger enabled” claim with “trigger available”. Per-brand blocks remain visible and actionable.
- Removed green and violet from running, idle, current-hour and timeline activity. Cyan is activity, amber is caution, slate is unknown.
- Static `IDLE` or `CAP REACHED` status no longer renders as “live workflow activity”. Latest reported state is labelled separately from active workflow evidence.
- The 24-hour strip is now an accessible projection with an explicit “not a health or execution claim” description. News uses turquoise; fired slots use a neutral outline.
- The manual trigger is 40px and full-width on mobile. Brand identifiers wrap without splitting the timezone arbitrarily.
- `test:p164` passes 18 checks. Lifecycle create/edit/pause/resume remain disabled.

### H. Scheduler calendar projection (read-only)

Files: `src/components/scheduler/SchedulerCalendar.tsx`, `src/components/scheduler/SchedulerCalendarView.tsx`, `src/lib/schedulerCalendar.ts`, `src/styles/scheduler-calendar.css`, `scripts/phase165-scheduler-calendar-certify.mjs`.

- Added a read-only Month / Week / Agenda calendar over two independent layers: declared cadence from `GET /schedule` and observed post records from `GET /posts`. Advisory optimal-time evidence from `GET /predictions/optimal-times` is a third, separate layer.
- The calendar does not call any mutation endpoint. It has no API import in the presentational view, no `triggerBrandPost`, no `createPost`, no governed-command dispatch and no scheduling bypass. The day drawer states the mutation boundary explicitly.
- Timezone handling is explicit. Brand-local cadence hours are converted to UTC instants and then to the selected display timezone. DST spring-forward gaps are `INVALID_TIME`, not silently shifted. DST fall-back ambiguity is marked `AMBIGUOUS` and resolves to the earlier occurrence with a warning. Missing brand timezones are `TIMEZONE_UNKNOWN`, not UTC.
- Post timestamps distinguish absolute instants (`Z` / offset), offset-less local timestamps (`TIMEZONE_UNKNOWN`), date-only values (`TIME UNKNOWN`) and unparseable values. Scheduled/queued/pending records with unparseable timestamps are listed in a warning banner and are not placed on the calendar. No synthetic timestamp is generated.
- `GET /posts` has no date-range contract in the current gateway. The calendar filters the returned collection client-side and labels the layer `POSTS PARTIAL · NO DATE RANGE`. It does not claim the visible month is a complete backend query.
- Per-brand daily caps are shown as an aggregate reference and marked `PARTIAL` when any brand cap is unknown. Post records do not carry brand attribution, so the calendar does not make a per-brand over-cap claim.
- Recurring content/news conflicts are consolidated into one banner instead of marking every day. Date-specific warnings (DST, timezone unknown, timestamp issues) remain on the affected day.
- Month view is an accessible grid with roving focus, arrow-key movement, `aria-current="date"`, per-day labels, a 40px mobile target, and a compact dot treatment on narrow screens. Week and Agenda views are available at every breakpoint. The day drawer is a labelled modal with focus trapping, Escape dismissal, focus restoration and body scroll lock.
- The current day is marked with a small cyan pulse and `TODAY` label in Month view, and a compact pulse in Week and Agenda headers. It is a current-day marker only, not a health, activity or publication claim. The pulse respects `prefers-reduced-motion`.
- ICS export is explicitly “current view”, provenance-labelled (`CADENCE_PROJECTION` / `OBSERVED_POST`), and skips events without a valid instant. It does not export an invented time.
- `test:p165` passes 33 checks covering timezone conversion, DST gap/ambiguity, timestamp parsing, workspace-scoped container wiring, no-mutation source checks, responsive CSS, advisory labelling, conflict consolidation, ICS escaping and the current-day marker boundary.

### I. Scheduler one-off scheduled post (governed, P167)

Files: `src/components/scheduler/ScheduleComposer.tsx`, `src/components/scheduler/ScheduleComposerPanel.tsx`, `src/lib/scheduleComposer.ts`, `src/styles/schedule-composer.css`, `src/pages/Scheduler/index.tsx`, `scripts/phase167-schedule-composer-certify.mjs`; KCPG `contracts/control-plane-command-registry.v1.json`; Python `api/routers/posts.py`, `services/scheduled_post_scope.py`.

- The composer previews a candidate one-off content scheduled post for an observed brand, local date and local time. It is reachable from the Scheduler page as **Preview schedule**; the existing **Create schedule** control for recurring cadence remains disabled.
- The composer validates the brand timezone with the same `zonedTimeToUtc` rules as the calendar. DST spring-forward gaps are blockers; DST fall-back repeats are warnings resolved to the earlier occurrence; a missing or invalid brand timezone is a blocker. No invalid local time is silently shifted.
- The preview checks the selected brand's declared cadence for the same date and same local time. A different time on the same day is not reported as a conflict. A reached current-day cap is disclosed as a warning with a current-day-only reference; it is not presented as a future-day guarantee. Conflicts and capacity are advisory; they do not claim admission.
- The preview event is `kind: 'preview'`, `status: 'PREVIEW'`, `provenance: 'PREVIEW_ONLY'` and renders as a dashed cyan calendar candidate labelled **PREVIEW · NOT SCHEDULED**. It is excluded from ICS export and is never persisted as a post or schedule by the preview.
- The composer reads the live KCPG registry through `api.getControlCommands()`. `posts.schedule` is advertised only when KCPG returns it. When advertised, ADMIT shows the command id and **Queue scheduled post** becomes available; when not advertised, ADMIT/EXECUTE/VERIFY stay locked and the exact missing contract is shown.
- `posts.schedule` is a low-risk, operator-scoped, workspace-required KCPG command (`control.write`, `posts.write`) that maps to the existing `POST /api/v1/posts` durable `scheduled_for` path. Its body allowlist excludes `state`, `risk_level`, `decision_id` and `idempotency_key`; KCPG applies `state=publish` and `risk_level=low`, so the command cannot be turned into immediate publication. It does not use `PUT /schedule`; that route still returns 501 / `HANDLER_NOT_FOUND` and is not a governed command.
- The Python route now rejects a `brand_id` that does not belong to the authenticated workspace before creating a scheduled post. The scheduler later publishes through the canonical pipeline; scheduling is not publication.
- The composer dispatches only through `runGovernedCommand`; it never calls `fetch`, `dispatchGovernedCommand`, a mutation API, or `PUT`. The result banner distinguishes queued (`scheduled_post_id`), uncertain and failed outcomes. It does not claim publication.
- `test:p167` passes 66 checks covering valid conversion, DST gap/repeat, missing timezone, missing brand, same-slot conflict, false-conflict avoidance, current-day cap, live-advertisement gating, payload construction, composer rendering, no-mutation source checks, page wiring, preview labelling, ICS exclusion and package registration. KCPG `test:contracts` covers `posts.schedule`; Python `tests/test_scheduled_post_brand_scope.py` covers cross-workspace rejection.

## 4. Module audit and decisions

Classifications use the forensic inventory (`REAL`, `PARTIAL`, `STUB`, `DUPLICATE`, `UNAVAILABLE`). Decisions are `KEEP`, `REBUILD`, `CONSOLIDATE` or `DELETE`. “Phase” refers to the roadmap in `docs/elite-module-roadmap.md`.

| Module | Route / component | Actual dependency evidence | Class | Decision | Provenance, actions and responsive notes | Phase |
| --- | --- | --- | --- | --- | --- | --- |
| Overview | `dashboard` / `DashboardPage` | `getCommandCenterSituation`, `getDashboardLive`, `getGatewayObservability`, `getGatewaySlo` | REAL | KEEP | Authoritative aggregate. Read-only. Explicit loading, empty, unavailable and stale states. Responsive command deck verified by P121/P127/P129. | 1 |
| Scheduler | `scheduler` / `SchedulerPage` | `getSchedule`, `getPosts`, `getOptimalPostingTimes`, `triggerBrandPost`, governed `posts.schedule` | PARTIAL | REBUILD | Schedule reads are real; per-brand immediate trigger is workspace-guarded. Governed one-off scheduled posts are delivered through `posts.schedule` and the existing `POST /api/v1/posts` `scheduled_for` path. Recurring create/edit/pause/resume still have no complete governed contract and remain unavailable. P147 covers evidence integrity; P164 covers state provenance, activity language and responsive controls; P165 covers the read-only Month/Week/Agenda calendar, timezone/DST truth, post-record projection, advisory layer and ICS export; P167 covers the preview composer, live command advertisement, governed queueing, same-slot conflict checks and result states. | 3 |
| Brands | `brands` / `BrandsPage` | `getBrands`, `brand.create` | REAL | KEEP | Workspace-scoped inventory plus governed create. No brand deletion or silent promotion. P94/P118 cover brand truth and accessibility. | 2 |
| Content / Publishing | `content`, `posts`, `quality`, `social`, `predictions` | `getBotStatus`, `getContentCandidates`, `getContentQueue`, `getPosts`, `getPostsPerformance`, `getQualityHistory`, `getQualityPosts`, `getSocialAccounts`, `getTwitterProviderStatus`, `getEngagementForecast` | REAL / PARTIAL | KEEP / CONSOLIDATE | Candidate staging, draft creation, deletion and failed-post retry are governed. Live publication remains a separate Action Kernel workflow. Analytics confidence and unknown values stay explicit. P93/P117/P108 cover post, draft and prediction truth. | 2 |
| Campaigns | No dedicated route. Campaign outcome attribution appears only as a `social_campaign_outcomes` source in Director publishing operations. | No campaign CRUD, launch or attribution contract is registered. | UNAVAILABLE | REBUILD | Do not present campaign management as available. The only observed campaign evidence is an outcome-attribution source inside Director publishing operations. A workspace-scoped campaign contract is required before any UI is promoted. | 6 |
| Mission Control | `dashboard`, `system-situation`, `system-command-center`, `control-plane-convergence`, `operational-command-surface`, `organism-intelligence` | Authoritative situation plus `getDirectorStatus`, `getDirectorTasks`, `getEvents`, `getDirectorOodaState`, and per-engine readiness methods | REAL / PARTIAL | KEEP / REBUILD | Shared mission context, source cards, explicit loading/error/stale states and organism graph. P158/P162/P163 cover Director projection, timeline states and readiness. | 1 |
| AI Software Engineering | `software-engineering` / `SoftwareEngineeringPage` | Existing engineering repository-binding APIs and workspace UX | PARTIAL | KEEP / REBUILD | Repository binding UI is preserved. Paused binding authority boundary and no auto-start behaviour are certified. No merge, deploy or repository mutation bypass was added. | 3 |
| Governance | `governance-operations` (legacy), `security-governance`, `autonomous`, `approval-workbench`, `audit` | `getGovernanceOperationsSources`, `getAutonomy*`, `getDirectorApprovals`, `getAuditLogs` | DUPLICATE / PARTIAL | CONSOLIDATE | Governance Operations duplicates surfaces already present in Approvals, Autonomy and Audit. Consolidate rather than duplicate state. P109/P133 cover boundary and workspace behaviour. | 4 |
| Approvals | `approval-workbench` / `ApprovalWorkbenchPage` | `getDirectorApprovals`, governed `director.task.approve`, `director.task.reject` | PARTIAL | REBUILD | Real governed approve/reject with explicit confirmation. No bulk approval or silent admission. P145 covers Director task evidence. | 4 |
| Audit | `audit` / `AuditLogsPage` | `getAuditLogs` | REAL | KEEP | Read-only audit projection. Workspace scope is required. No client-side audit fabrication. P133 covers governance workspace behaviour. | 4 |
| Integrations | `integrations` / `IntegrationsPage` | `getIntegrations`, `getPlugins` | REAL | KEEP | Read-only inventory. Connector mutation, webhook setup and manual sync remain unavailable without dedicated governed contracts. P150 covers the GitHub connector contract. | 5 |
| Health | No standalone route. Health is embedded in `security` (`getDeepHealth`, `getSystemHealth`) and `reliability-operations`. | `getDeepHealth`, `getSystemHealth`, `getMonitoringStats` | PARTIAL | CONSOLIDATE | Configuration is not readiness. Health must remain UNKNOWN or UNAVAILABLE when telemetry is absent. Consolidate under Reliability & Operations rather than add another health route. P5/P104 cover reliability and missing telemetry. | 4 |
| Intelligence | `intelligence-learning-operations` / `IntelligenceLearningOperationsPage` | `getIntelligenceLearningSources` | PARTIAL | REBUILD | Read-only knowledge, learning, experiment and memory inspection. No mutation authority. P131 covers intelligence workspace truth. | 5 |
| Memory | No dedicated route. The Knowledge & Memory panel inside `intelligence-learning-operations` reads `snapshot.memory`. | `getIntelligenceLearningSources`; memory records render `NOT EXPOSED` when absent. | PARTIAL / UNAVAILABLE | REBUILD | Durable memory is backend-owned. The UI can inspect records and provenance but cannot write, promote or silently consolidate memory. A dedicated authoritative memory contract is required before this becomes a first-class module. | 5 |
| Analytics | `analytics`, `apianalytics`, `predictions` | `getAnalyticsPerformance`, `getMetrics`, `getEngagementForecast`, `getOptimalPostingTimes`, `getPredictionConfidence` | REAL / PARTIAL | KEEP | Read-only. Forecast confidence and unknown samples stay explicit. P108 covers prediction confidence. | 5 |
| Workspace | `workspaces` (legacy), `customer-settings` (local-tool), global workspace context | `getWorkspaces`, `switchWorkspace`, governed `workspace.create` | DUPLICATE | CONSOLIDATE | Workspace switching is an authoritative session re-bind, not a local preference. The legacy route duplicates the shell context. Preserve session isolation and tenant/workspace scope. P82/P87/P163 cover workspace authority and mobile positioning. | 1 |
| Settings | `settings` / `SettingsPage` | `getSystemHealth`, `switchWorkspace`; local display preferences | PARTIAL | REBUILD | The prior alignment row said `example`; it was corrected to observed calls. Connection and system-health panels are real; server-side settings mutation is not claimed. | 1 |
| AI Brain | `brain` / `AIBrainPage` | `getOrganismMind` | PARTIAL | REBUILD | Observational. Warmup and cache-prune controls are intentionally unavailable because no live contract is registered. P105 covers intelligence operations. | 5 |
| Director | `director` / `DirectorPage` | `getDirectorBriefing`, `getDirectorStatus`, `getDirectorTasks`; OODA endpoints; mission context | REAL | KEEP | Shared mission context, Director tasks and governed task decisions. Conversation transcript remains UNAVAILABLE with the exact missing contract. P91/P97/P138/P139/P158 cover Director truth, evidence, workspace and projection. | 3 |
| OODA | No standalone route. Director cognition tab and `autonomous` OODA visualizer. | `getDirectorOodaState`, `getDirectorOodaWorldModel`, `getDirectorOodaPriorities`, `getDirectorOodaActionPreferences`, `getDirectorOodaCausalInsights`, `getDirectorOodaLearnerReport`, `getDirectorOodaIntelligenceReport` | PARTIAL | CONSOLIDATE | Embedded in Director and Autonomy. Unrecognized phases render UNKNOWN. No standalone OODA route is claimed. | 5 |
| Content Engine | `content` / `ContentEnginePage` | `getBotStatus`, `getContentCandidates`, `getContentQueue`; `content.candidate.stage`, `posts.create_draft` | REAL | KEEP | Candidate staging and draft creation are governed. Publishing is not performed here. P93/P117 cover post and draft truth. | 2 |
| Meta Engine | `metaengine` / `MetaEnginePage` | `getMetaEngines`, `getMetaIncidents`, `getMetaStatus`; `meta.diagnose`, `meta.heal` | REAL | KEEP | Diagnosis and healing dispatch through governed KCPG commands. Read-only incidents remain observational. P102 covers Meta status truth. | 4 |
| Condition Engine | `condition` / `ConditionEnginePage` | `evaluateConditionProbe`, `getConditionBaselines`, `getConditionDecisions`, `getConditionExperiments`, `getConditionHealth` | REAL | KEEP | Workspace-authorized read-only sample evaluation. It never runs actions or changes experiments. P107/P146 cover refresh and evidence integrity. | 4 |
| Guardian | `guardian` / `GuardianPage` | `getGuardianStatus`, `getGuardianIssues`, `getGuardianBlocklist`, `getRecentLogs`; governed `guardian.scan`, `guardian.lockdown`, blocklist commands | REAL | KEEP | Reads are backend-bound; mutations use governed KCPG commands. P101/P141 cover incident evidence and Guardian authority. | 4 |
| Council | `council` / `CouncilDecisionCenterPage` | `getCouncilHistory`, `getCouncilMembers`, `getCouncilStats`; governed `council.vote` | REAL | KEEP | Votes are governed. Proposal creation remains unavailable without a create contract. P106 covers Council evidence. | 4 |
| Swarm Runtime | No standalone route. Director Swarm operations tab plus `getWorkforceExecutionStatus`. | `getWorkforceExecutionStatus`; Director swarm assessment/execution endpoints already exist behind Director controls. | PARTIAL | CONSOLIDATE | Specialist orchestration is not a separate top-level module. Assessment does not start execution or admit a mission. No new execution bypass was introduced. | 5 |
| Agent / workforce records | `workforce` (legacy), `workforce-operations`, `ai-fabric` | `getWorkforceExecutionStatus`, `getAutonomousWorkforceBridgeStatus`, `getCommandCenterReadModel`, `getWorkforceOperationsSources`, `getAIProfiles` | PARTIAL / DUPLICATE | CONSOLIDATE | Read-only rosters, runtime projections and profile inventory. No agent mutation, budget mutation or silent takeover. P163 covers workforce readiness. | 5 |

## 5. Tests and observed results

All commands below were run from the repository root against the hardening head. Results are observed, not projected.

| Command | Result |
| --- | --- |
| `npm run typecheck` | exit 0 |
| `npm run test:p72` | PASS — 5/5 mobile-first invariants |
| `npm run test:p124` | PASS — responsive and accessibility safeguards present |
| `npm run test:p158` | PASS — Director Mission Control projection is read-only and wired to the control endpoint |
| `npm run test:p159` | PASS — 119 routes, 51 aliases, 65 aligned contracts, 65 summary records; summary `{authoritative:2, backend-bound:61, legacy-mutation:0, local-tool:2, unbound:0}` |
| `npm run test:p160` | PASS — 119 routes, 51 aliases, truth bar wired |
| `npm run test:p161` | PASS — 44 governed commands, 5 guardian candidates, fail-closed preview parity, explicit admission and cancellation gates |
| `npm run test:p162` | PASS — LOADING/EMPTY/STALE/UNAVAILABLE/ERROR/UNKNOWN states, shared context, Director contract and evidence actions |
| `npm run test:p163` | PASS — explicit state mapping, configuration-not-readiness, workspace switching, overlap guards, per-source isolation and route wiring |
| `npm run test:p164` | PASS — 18 checks: scheduler state provenance, activity language, timezone wrapping and mobile trigger |
| `npm run test:p165` | PASS — 33 checks: calendar timezone/DST truth, post projection, no-mutation boundary, ICS export, responsive semantics and current-day marker |
| `npm run test:p166` | PASS — 14 checks: one mission-context builder, Director-page shared tab, shared timeline/graph and explicit transcript contract |
| `npm run test:p167` | PASS — 48 checks: schedule preview conversion, DST, conflicts, command gate, no-mutation boundary and ICS exclusion |
| `npm run test:engineering-repository-binding` | PASS — paused binding handler authority boundary |
| `npm run test:engineering-workspace-ux` | PASS — no auto-start behaviour |
| `npm run test:transport` | PASS — realtime freshness and canonical URL cases |
| `npm run build` | exit 0 |

## 6. Visual evidence

Screenshots were captured from the real `MissionTimeline` and `DirectorMissionContextView` components rendered with fixture data. The fixture is labelled as not live telemetry. Chromium DevTools device emulation measured the rendered width at each breakpoint.

| View | Evidence | Observed measurement |
| --- | --- | --- |
| Desktop 1440 | `docs/visual-evidence/mission-context-desktop.png` | viewport 1440, `scrollWidth` 1440, `clientWidth` 1440, no horizontal overflow |
| Tablet 768 | `docs/visual-evidence/mission-context-tablet.png` | viewport 768, `scrollWidth` 768, `clientWidth` 768, no horizontal overflow |
| Mobile 390 | `docs/visual-evidence/mission-context-mobile.png` | viewport 390, `scrollWidth` 390, `clientWidth` 390, no horizontal overflow |
| Loading state | `docs/visual-evidence/mission-context-loading.png` | counts `…`, footer `event count pending`, no empty/healthy assertion |
| Scheduler desktop 1200 | `docs/visual-evidence/scheduler-brand-states-desktop.png` | viewport 1200, `scrollWidth` 1200, `clientWidth` 1200, no horizontal overflow |
| Scheduler mobile 390 | `docs/visual-evidence/scheduler-brand-states-mobile.png` | viewport 390, `scrollWidth` 390, `clientWidth` 390, no horizontal overflow |
| Calendar desktop 1440 | `docs/visual-evidence/scheduler-calendar-desktop.png` | viewport 1440, `scrollWidth` 1440, `clientWidth` 1440, calendar height 1149, no horizontal overflow |
| Calendar mobile 390 | `docs/visual-evidence/scheduler-calendar-mobile.png` | viewport 390, `scrollWidth` 390, `clientWidth` 390, calendar height 1185, no horizontal overflow |
| Calendar today marker desktop 1200 | `docs/visual-evidence/scheduler-calendar-today-desktop.png` | viewport 1200, Month view rendered from fixture data, cyan pulse + `TODAY` visible on 8 December, no horizontal overflow observed |
| Calendar today marker mobile 390 | `docs/visual-evidence/scheduler-calendar-today-mobile.png` | viewport 390, Month view rendered from fixture data, compact pulse + `TODAY` visible, no horizontal overflow observed |
| Scheduler composer desktop 1200 | `docs/visual-evidence/scheduler-composer-preview-desktop.png` | viewport 1200, composer rendered with `posts.schedule` advertised as a layout fixture, queue control visible, no horizontal overflow observed |
| Scheduler composer mobile 390 | `docs/visual-evidence/scheduler-composer-preview-mobile.png` | viewport 390, `scrollWidth` 390, `clientWidth` 390, no horizontal overflow |
| Day detail desktop 600 | `docs/visual-evidence/scheduler-calendar-detail-desktop.png` | viewport 600, `scrollWidth` 600, `clientWidth` 600, drawer height 1358, no horizontal overflow |
| Day detail mobile 390 | `docs/visual-evidence/scheduler-calendar-detail-mobile.png` | viewport 390, `scrollWidth` 390, `clientWidth` 390, drawer height 1793, no horizontal overflow |

## 7. Limitations and unknowns

- No live KCPG gateway or production backend was available in this environment. The audit proves frontend contract posture, component behaviour and static wiring. It does not prove live endpoint availability, live command advertisement or production data freshness.
- The visual harness uses fixture data. It demonstrates state rendering and responsive layout, not production telemetry.
- Responsive checks used Chromium DevTools device emulation at 390, 768 and 1440 CSS pixels with measured `scrollWidth` and `clientWidth`. There was no touch testing, mobile Safari run or full assistive-technology audit.
- CI checks on GitHub were not re-run by this local session. Local typecheck, targeted certifications, transport checks and production build passed. PR checks must be read from GitHub after the push.
- `Campaigns` and a first-class `Memory` module remain UNAVAILABLE or PARTIAL. No backend contract was invented to make them appear complete.
- The `settings` alignment metadata drift was corrected, but the Settings page still mixes local display preferences with authoritative session and health reads. A future pass should split those concerns explicitly.
- The calendar's post layer is a client-side filter of `GET /posts`; the gateway does not expose a date-range post query. A month with no returned post records is therefore “no observed records in the returned collection”, not proof that the backend has no posts for that month. The UI labels this limitation.
- The calendar's advisory layer depends on the shape of `GET /predictions/optimal-times`. A non-empty payload with no recognised day/hour/score windows is marked `UNAVAILABLE`, not “no optimal times”. The layer never schedules or dispatches.
- The calendar's ICS export is a projection of the current view. Events without a valid instant are excluded and the UI reports the count. The ICS is not a governed publication record.
- No live KCPG gateway was available, so the calendar and composer were visually exercised with fixture data and component-level rendering. Page-level live-backend screenshots, live command advertisement, live dispatch and live scheduled-post creation remain unverified.
- Scheduler one-off scheduled posts are delivered through `posts.schedule` and the existing `POST /api/v1/posts` `scheduled_for` path. Recurring cadence create/edit/pause/resume remains unavailable: `PUT /api/v1/schedule` still returns 501 / `HANDLER_NOT_FOUND` and is not a governed command. The Scheduler page's **Create schedule** control remains disabled.
- The composer's capacity reference is a current-day brand cap, not a future-date capacity guarantee. Conflict checks are limited to the returned `GET /schedule` snapshot and are advisory, not an admission decision. The one-off scheduled post is content-only; one-off news scheduling is not represented by the backend contract.
- No merge, deployment, repository mutation, approval bypass or direct execution path was added.

## 8. Integration order and PR handling

1. Keep `integration/elite-phase1-5` as the reviewable integration branch and update PR #200 with this hardening commit.
2. Do not close #195–#199 automatically. They remain the provenance for the individual phases.
3. Resolve overlapping shell, registry and contract rows only in the integration branch; do not rewrite the individual PR branches.
4. Merge and deploy remain owner decisions. This branch is review-only.
