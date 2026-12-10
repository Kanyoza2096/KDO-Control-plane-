# KDO Command Center — Phased Module Roadmap

Status: planning evidence. This roadmap does not claim that any phase beyond the delivered hardening pass is complete.

The ordering follows one rule: truth, authority and workspace isolation before surface area. A module is promoted only when its backend contract, provenance, freshness and governance path are explicit. A route that renders is not a capability that works.

## Phase summary

| Phase | Theme | Modules | Exit criteria |
| --- | --- | --- | --- |
| 1 | Truth and shell foundation | Overview, Mission Control, Workspace, Settings, shell/navigation | One route registry, one workspace context, explicit LOADING/EMPTY/ERROR/UNAVAILABLE/STALE states, no duplicate route entries, engineering binding preserved |
| 2 | Publishing core | Brands, Content Engine, Posts, Content Quality, Social Accounts, Predictions | Draft/stage/retry/delete are governed; live publish remains a separate Action Kernel workflow; no UI path claims publication from a draft |
| 3 | Scheduling, engineering and Director context | Scheduler, AI Software Engineering, Director | Scheduler schedule lifecycle has a complete governed contract; the read-only calendar remains a projection with no mutation path; engineering repository binding remains read-only until explicitly authorized; Director conversation transcript contract is either implemented or remains UNAVAILABLE |
| 4 | Governance and operational assurance | Approvals, Audit, Governance, Guardian, Council, Meta Engine, Condition Engine, Health | Every mutation is a governed command; approvals require explicit confirmation; audit is append-only and workspace-scoped; health never promotes configuration to readiness |
| 5 | Intelligence and organism memory | AI Brain, OODA, Intelligence, Memory, Analytics, Swarm Runtime, Agent/workforce records, Integrations | Read-only projections carry provenance and freshness; missing memory/topology contracts remain UNKNOWN/UNAVAILABLE; no agent or budget mutation is exposed without authority |
| 6 | Campaigns and cross-engine optimisation | Campaigns, cross-engine attribution and optimisation | A workspace-scoped campaign contract exists; attribution is evidence-backed; campaign actions remain governed and distinct from advisory recommendations |

## Module-to-phase matrix

| Module | Phase | Current class | Current decision | Promotion gate |
| --- | --- | --- | --- | --- |
| Overview | 1 | REAL | KEEP | Maintain authoritative aggregate and explicit unknown states |
| Mission Control | 1 | REAL / PARTIAL | KEEP / REBUILD | Shared mission context and source-level truth states |
| Workspace | 1 | DUPLICATE | CONSOLIDATE | One authoritative session re-bind; legacy route retired after parity |
| Settings | 1 | PARTIAL | REBUILD | Separate local preferences from authoritative health/session reads |
| Brands | 2 | REAL | KEEP | Governed create plus truthful inventory |
| Content / Publishing | 2 | REAL / PARTIAL | KEEP / CONSOLIDATE | Draft and publish remain separate; no publish claim from draft |
| Content Engine | 2 | REAL | KEEP | Candidate staging and draft creation only |
| Content Quality | 2 | REAL | KEEP | Quality evidence and unavailable states |
| Social Accounts | 2 | REAL | KEEP | Governed account creation and health checks |
| Predictions / Experiments | 2 | REAL / PARTIAL | KEEP | Confidence and unknown samples explicit |
| Scheduler | 3 | PARTIAL | REBUILD | Read-only calendar, preview composer and governed one-off scheduled post delivered; recurring create/edit/pause/resume contract still required |
| AI Software Engineering | 3 | PARTIAL | KEEP / REBUILD | Repository binding and workspace UX preserved; execution remains separately authorized |
| Director | 3 | REAL | KEEP | Shared mission context consumed by the Director page; transcript contract implemented or UNAVAILABLE |
| Approvals | 4 | PARTIAL | REBUILD | Governed approve/reject with explicit confirmation and audit |
| Audit | 4 | REAL | KEEP | Append-only, workspace-scoped read model |
| Governance | 4 | DUPLICATE / PARTIAL | CONSOLIDATE | Remove duplicate governance surfaces; one decision path |
| Guardian | 4 | REAL | KEEP | Governed security mutations; read-only incident evidence |
| Council | 4 | REAL | KEEP | Governed votes; proposal creation only with a registered contract |
| Meta Engine | 4 | REAL | KEEP | Governed diagnose/heal; incidents remain observational |
| Condition Engine | 4 | REAL | KEEP | Read-only probe; no action execution |
| Health | 4 | PARTIAL | CONSOLIDATE | Health under Reliability & Operations; no configuration-as-readiness |
| AI Brain | 5 | PARTIAL | REBUILD | Authoritative cognition contract; no unavailable controls marketed as live |
| OODA | 5 | PARTIAL | CONSOLIDATE | Embedded in Director/Autonomy; explicit UNKNOWN phase |
| Intelligence | 5 | PARTIAL | REBUILD | Read-only knowledge/learning with provenance |
| Memory | 5 | PARTIAL / UNAVAILABLE | REBUILD | Dedicated authoritative memory contract; no silent writes |
| Analytics | 5 | REAL / PARTIAL | KEEP | Read-only metrics with confidence and freshness |
| Swarm Runtime | 5 | PARTIAL | CONSOLIDATE | Specialist orchestration under Director controls; no new bypass |
| Agent / workforce records | 5 | PARTIAL / DUPLICATE | CONSOLIDATE | Read-only rosters and runtime projections; no agent mutation |
| Integrations | 5 | REAL | KEEP | Read-only inventory; connector mutation only with governed contracts |
| Campaigns | 6 | UNAVAILABLE | REBUILD | Workspace-scoped campaign CRUD/launch/attribution contract |

## Phase 1 — Truth and shell foundation

Scope: global shell, route registry, navigation, workspace context, token layer, Mission Control overview, Settings connection surface.

Delivered in this hardening pass:

- One route registry with 119 routes and 51 aliases; no duplicate IDs.
- One workspace/session context; workspace changes invalidate old observations.
- Mission Timeline explicit states and shared mission context.
- Status tone discipline: green only for verified healthy; cyan for activity; amber for caution; rose for failure; grey for unknown.
- Engineering repository binding preserved and certified.

Exit criteria:

- `npm run typecheck` passes.
- Route inventory and shell truth certifications pass.
- No duplicate route IDs, aliases or contract rows.
- Loading never renders as empty or healthy.
- Workspace switch cannot leave stale data from the previous workspace.

Remaining work:

- Split Settings into local preferences and authoritative health/session panels.
- Retire the legacy Workspaces route after the shell context reaches parity.

## Phase 2 — Publishing core

Scope: Brands, Content Engine, Posts, Content Quality, Social Accounts, Predictions.

Principles:

- Draft, stage, retry and delete are governed commands.
- Live publication is a separate Action Kernel workflow. A draft is not a publication.
- Quality and prediction evidence must show confidence, sample size and freshness; missing evidence is UNKNOWN.

Exit criteria:

- Every mutation maps to a registered governed command.
- No UI path claims a live post from a draft or a scheduled item.
- Failed posts expose retry and evidence, not optimistic success.
- Content Quality and Predictions expose unavailable/unknown states.

Tests: `test:p93`, `test:p117`, `test:p108`, `test:p118`, `test:p119`.

## Phase 3 — Scheduling, engineering and Director context

Scope: Scheduler, AI Software Engineering, Director, mission context, Director conversation.

Principles:

- Scheduler one-off scheduled posts are governed through `posts.schedule`. Recurring schedule lifecycle still needs a complete governed contract before create/edit/pause/resume are enabled. Immediate per-brand trigger remains workspace-guarded and separately confirmed.
- Engineering repository binding is preserved. Repository mutation, merge and deploy remain outside the UI unless explicitly authorized and governed.
- Director conversation requires the missing read contract:
  `GET /director/conversations/{conversation_id}/messages`
  with workspace-scoped read-only authorization and fields `message_id`, `mission_id`, `role`, `content`, `created_at`, `provenance`.
- Until that contract exists, the Director panel must remain UNAVAILABLE. No fake transcript.

Delivered increment (P164): the Scheduler page now shows explicit state provenance, uses cyan for activity and neutral/amber for caution/unknown, no longer labels a static status as live activity, and provides a 40px mobile trigger. Lifecycle commands remain blocked.

Delivered increment (P165): the Scheduler page now includes a read-only Month / Week / Agenda calendar over declared cadence (`GET /schedule`), observed post records (`GET /posts`) and advisory optimal-time evidence (`GET /predictions/optimal-times`). It distinguishes absolute instants, offset-less timestamps, date-only values and unparseable values; marks DST gaps as INVALID and DST fall-back as AMBIGUOUS; labels `GET /posts` as partial because no date-range contract exists; and exports the current view to provenance-labelled ICS without inventing a time. The calendar has no mutation endpoint, no governed-command dispatch and no scheduling bypass. Recurring cadence conflicts are consolidated into one banner; date-specific warnings remain on the affected day. The current day is marked with a small cyan pulse and `TODAY` label; it is a current-day marker, not a health or activity claim.

Delivered increment (P167): the Scheduler page now includes a scheduled-post preview composer over the observed cadence. It validates brand timezone, DST gaps/repeats, same-slot conflicts and current-day capacity, renders the candidate as `PREVIEW · NOT SCHEDULED` and excludes it from ICS. When the live KCPG registry advertises `posts.schedule`, ADMIT becomes available and **Queue scheduled post** dispatches only through the governed command path; otherwise ADMIT/EXECUTE/VERIFY remain locked. The command maps to the existing `POST /api/v1/posts` durable `scheduled_for` path and creates a queued post intent, not a publication. The composer does not use the static `PUT /schedule` route, which returns 501 and is not a governed command.

Delivered increment (P166): the Director page now consumes the same `buildMissionContext` projection as the Mission Timeline. A dedicated Mission context tab feeds the builder from situation, Director tasks, mission index and mission graph, and renders the shared timeline summary, organism/mission graph and explicit transcript contract. The transcript remains UNAVAILABLE with the exact missing read contract; no frontend conversation or duplicate mission state is created.

Delivered increment (P168): Content Engine, Content Quality and Predictions now expose independent workspace-scoped source states. Candidate/queue reads no longer clear each other; Content Quality no longer uses manual polling or silent error handling; Predictions no longer substitutes forecast data for optimal-time evidence or collapses partial endpoint failure into one all-or-nothing error. Publishing surfaces use cyan for observed activity and do not use purple/violet. See `docs/KDO-P168-Publishing-Source-Truth.md`.

Exit criteria:

- Scheduler one-off scheduled-post commands are advertised, authorized and audited. Recurring cadence lifecycle commands remain disabled until contracted.
- The read-only calendar remains a projection: no create/edit/pause/resume action is exposed, and no missing timestamp or timezone is promoted to a valid instant.
- Engineering binding and workspace UX certifications pass.
- Director timeline, Director context and organism graph share one mission projection.
- Director transcript is either implemented against the contract or explicitly UNAVAILABLE.

Tests: `test:p147`, `test:p164`, `test:p165`, `test:p166`, `test:p167`, `test:p168`, `test:engineering-repository-binding`, `test:engineering-workspace-ux`, `test:p158`, `test:p162`.

## Phase 4 — Governance and operational assurance

Scope: Approvals, Audit, Governance, Guardian, Council, Meta Engine, Condition Engine, Health.

Principles:

- Every mutation is a governed command with role, scope, workspace, risk, policy and idempotency checks.
- Approvals require explicit operator confirmation. There is no bulk approval, silent admission or client-side authority.
- Audit is append-only and workspace-scoped.
- Health is evidence, not configuration. A configured connector is not a healthy connector.
- Governance Operations is consolidated into Approvals, Autonomy and Audit rather than duplicated.

Exit criteria:

- No direct mutation bypass remains on governance surfaces.
- Approvals and audit are linked by transaction and evidence identifiers.
- Guardian, Council and Meta mutations are governed.
- Health states distinguish UNKNOWN, UNAVAILABLE, STALE and verified healthy.

Tests: `test:p101`, `test:p102`, `test:p106`, `test:p107`, `test:p109`, `test:p133`, `test:p141`, `test:p145`, `test:p146`.

## Phase 5 — Intelligence and organism memory

Scope: AI Brain, OODA, Intelligence, Memory, Analytics, Swarm Runtime, Agent/workforce records, Integrations.

Principles:

- Read-only projections carry source, path, version, observed timestamp and freshness.
- Missing memory, topology or workforce contracts remain UNKNOWN/UNAVAILABLE.
- Static architecture metadata is labelled as static; it is not live topology.
- Swarm assessment is advisory. Assessment does not admit a mission or start execution.
- No agent, budget or team mutation is exposed without an authoritative contract.

Exit criteria:

- Every intelligence card derives its state from explicit evidence.
- Memory and topology have authoritative contracts or remain unavailable.
- OODA phase is explicit or UNKNOWN; no inferred phase.
- Workforce and agent records are read-only unless a governed mutation contract exists.

Tests: `test:p105`, `test:p131`, `test:p163`, `test:p150`.

## Phase 6 — Campaigns and cross-engine optimisation

Scope: Campaigns, campaign attribution, cross-engine optimisation.

Principles:

- Campaign management is currently UNAVAILABLE. The only observed campaign evidence is an outcome-attribution source inside Director publishing operations.
- Do not add a campaign UI until a workspace-scoped campaign contract exists.
- Campaign actions must be governed and distinct from advisory recommendations.
- Attribution must be evidence-backed; missing attribution is UNKNOWN, not zero.

Exit criteria:

- Campaign CRUD, launch, pause and attribution contracts are registered and authorized.
- Campaign outcomes link to posts, providers and evidence identifiers.
- No campaign UI claims live performance without observed attribution.

## Explicit non-claims

- This roadmap does not claim that Campaigns, Memory, a standalone Health route or a standalone Swarm Runtime route exist today.
- This roadmap does not claim that every backend-bound route has a live endpoint.
- This roadmap does not authorize a merge, deployment, repository mutation or execution bypass.
- This roadmap does not replace owner review of PR #195–#200.
