# Director v2 Mission Control — Frontend Alignment Audit

**Target branch:** `KDO` (the production-serving frontend branch)  
**Scope:** Frontend architecture and API-contract alignment only  
**Safety:** This change does not dispatch Director commands, mutate production data, enable runtime flags, or change backend governance.

## Executive finding

The registered Director route renders `DirectorWorkspace` as its canonical experience. That workspace still presents an older operational taxonomy (Overview, Engineering awareness, Tasks & missions, Decisions, Strategic plans, Capabilities, Learning, Collaboration runs, Diagnostics). It loads useful Director feeds, but it does not present the v2 orchestration lifecycle as one connected operator journey.

The v2 collaboration experience is split across two surfaces:

- `src/pages/AIChat/index.tsx` renders the live advisory collaboration experience: per-engine consultation progress, the collaboration timeline, follow-up exchanges, evidence agreement/disagreement, Director synthesis, and a separate strategic-planning handoff.
- `src/pages/Director/DirectorWorkspace.tsx` reads persisted collaboration history and strategic plans, but its collaboration tab is read-only and its strategic-plan staging path is limited to eligible `read_only_review` capabilities.
- `src/pages/Director/NativeMissionRuntimePanel.tsx` already renders durable mission events, task assignments, engine progress, peer messages, evidence references, disagreements, budgets, approvals, execution, and recovery. It is task-feed-driven, so the operator can encounter a dead end before a mission has admitted tasks.

The problem is therefore primarily **workflow composition, discoverability, and lifecycle continuity**, not absence of every v2 component.

## Contract-to-UI map

| v2 lifecycle / acceptance criterion | Existing frontend implementation | Alignment gap |
|---|---|---|
| Intelligence and consultation | AI Chat Director deliberation; Director engineering-awareness feed | Not surfaced as the Director's first-class entry workflow |
| Visual collaboration execution timeline | AI Chat collaboration timeline | Separated from Director Mission Control |
| Live progress for each participating engine | AI Chat consultation cards; mission runtime engine progress | No unified view across collaboration and admitted mission |
| Durable engine-to-engine questions / responses | AI Chat collaboration follow-ups; mission runtime peer messages | Two different lifecycle representations; handoff into mission provenance needs a continuous view |
| Evidence provenance and disagreement | AI Chat comparison; mission runtime evidence and disagreement register | Split between advisory run and durable mission journal |
| Consolidated recommendation and dissent | AI Chat synthesis and disagreement panels | Recommendation-to-plan handoff is separate from the Director workspace |
| Recommendation → strategic plan → verification → admission | Director plan builder, verification, and governed stage command | Current workspace stage UI explicitly limits admission to read-only review capabilities; this is not a general v2 lifecycle surface |
| Durable mission runtime | `NativeMissionRuntimePanel`, mission graph, timeline API | Runtime is not the primary Director landing view and depends on mission-linked tasks already being present |
| Approval, execution, verification, recovery | Governed runtime commands and task controls | Must remain visibly separate from advisory collaboration and plan verification |

## Existing contracts and components to reuse

Do not create parallel APIs, state stores, schedulers, or engine registries.

- `api.getDirectorMissionGraph` — workspace mission/task dependency graph.
- `api.getDirectorMissionTimeline` — durable mission event timeline.
- `api.getDirectorStrategicPlans` and `api.getDirectorStrategicPlanVerification` — persisted advisory plans and fresh verification.
- `director.collaboration.read` — persisted advisory collaboration history.
- `director.mission.stage` — existing governed admission command (current UI restricts its use to eligible read-only review plans).
- Existing `director.mission.runtime.*` governed commands — assignment, task execution, recovery review/reconciliation, and peer messaging.
- `NativeMissionRuntimePanel` — retain and evolve rather than replace.
- AI Chat's collaboration timeline, comparison, follow-up, and recommendation components — extract or reuse through shared components/API state; do not duplicate their logic.

The v2 runtime architecture document describes an additive orchestration runtime, native engine adapters, durable mission aggregate/event journal, bounded messages and budgets, and a strict governance boundary. Its six Mission Control acceptance criteria are the source of truth for this frontend alignment.

## Target Director v2 information architecture

The Director route should become one connected Mission Control with these operator stages:

1. **Mission Control** — current lifecycle position, active collaboration/mission summary, stale/unavailable feeds, attention items, and next governed transition.
2. **Intelligence & Collaboration** — launch/observe advisory collaboration; live engine progress; durable follow-up exchanges; bounded-round/budget indicators.
3. **Evidence & Recommendation** — provenance, freshness, comparison, agreements, disagreements, unresolved dissent, and consolidated recommendation.
4. **Strategic Plans** — create/review a plan from a recommendation; preserve provenance; show advisory-only authority; verify against fresh evidence.
5. **Mission Admission** — explicit governed transition with admission receipt, idempotency/correlation identity, and clear approval-required initial task state.
6. **Mission Runtime** — durable mission timeline, DAG/dependencies, task ownership/assignments, engine progress, messages/handoffs, budget, failures, recovery, approval, execution, and authoritative outcomes.

Capabilities, Learning, Engineering awareness, and Diagnostics remain available as supporting/secondary workspaces. They should not compete with the primary lifecycle navigation.

## Required UI invariants

- Collaboration and recommendations are advisory and must visibly show that they grant no execution authority.
- Strategic plan creation and verification do not admit missions or execute tasks.
- Mission admission is a separate governed command; never emulate it with direct database writes.
- Admission creates tasks in the contractually required approval state. Assignment is not approval.
- Only separately approved, dependency-ready tasks may be executed through governed commands.
- External side effects (including Facebook publishing) remain behind their existing authorization and Action Kernel boundaries.
- Preserve uncertain command outcomes. Never offer a blind retry when a dispatch may have persisted.
- Unknown, stale, partial, or unavailable evidence must not be rendered as healthy or as an observed zero.
- Every read and action remains workspace-scoped and uses existing API/command descriptors.
- Existing collaboration history, strategic plans, missions, tasks, and event journals remain readable during the transition.

## Implementation sequence

### UI phase A — shared lifecycle shell
- Replace the old top-level tab taxonomy with the six lifecycle stages above.
- Keep secondary operational workspaces reachable without deleting their existing panels.
- Add a persistent lifecycle/status strip showing the observed stage and source freshness, never inferred completion.
- Make the Mission Control landing view useful before the first mission exists.

### UI phase B — collaboration and evidence integration
- Extract shared collaboration timeline, consultation-progress, follow-up, comparison, and recommendation views from AI Chat.
- Preserve the existing governed AI Chat request path and bounded consultation behavior.
- Link collaboration run identity and evidence provenance into the strategic-plan handoff.
- Clearly distinguish advisory collaboration records from durable mission events.

### UI phase C — governed plan-to-mission transition
- Reuse existing plan creation and verification APIs.
- Present admission as a separate governed transition and show its authoritative receipt/state.
- Remove the implication that the current read-only-review-only admission UI represents the full v2 task model; reflect backend capability and feature-gate state explicitly.
- Do not enable any backend runtime flag or broaden admission contracts in a frontend-only change.

### UI phase D — mission runtime as the continuation of the same journey
- Promote the existing Native Mission Runtime panel into the primary runtime stage.
- Support mission selection from authoritative mission/graph feeds, not only by discovering a task in the generic task feed.
- Keep event timeline, engine progress, questions, evidence, budget, recovery, approval, and execution connected to the selected mission.
- Render explicit empty, unavailable, stale, and not-yet-admitted states.

### Verification
- Component tests for stage navigation, empty/pre-admission state, stale/unavailable feeds, and lifecycle boundaries.
- Contract tests that assert existing endpoint and command IDs are used unchanged.
- Tests that collaboration cannot call admission/execution and that plan verification cannot imply admission.
- Regression tests for uncertain command outcomes and approval-required task state.
- Build/typecheck and focused frontend test suite before proposing merge.
- No production execution or database mutation as part of this UI refactor.

## Out of scope

- Enabling `KDO_DIRECTOR_MISSION_RUNTIME_V2`.
- Changing production database schema or RPCs.
- Replacing the Director backend, specialist engines, task scheduler, or Action Kernel.
- Treating multi-prompt LLM collaboration as native multi-engine task execution.
- Broadening external-action permissions or bypassing KCPG governance.

## Source files audited

- `src/pages/Director/index.tsx`
- `src/pages/Director/DirectorWorkspace.tsx`
- `src/pages/Director/NativeMissionRuntimePanel.tsx`
- `src/pages/Director/DirectorTabs.tsx` and `DirectorLanding.tsx` (legacy landing components; registered route currently selects `DirectorWorkspace`)
- `src/pages/AIChat/index.tsx`
- `src/lib/apiClient.ts`
- `src/lib/controlPlaneCommands.ts`
- Backend architecture reference: `docs/DIRECTOR_ORCHESTRATION_ARCHITECTURE.md`
