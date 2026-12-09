# Director v2 Mission Control — Frontend Alignment Audit

**Target branch:** `KDO` (the production-serving frontend branch)  
**Scope:** Frontend architecture and API-contract alignment only  
**Safety:** This change does not dispatch Director commands, mutate production data, enable runtime flags, or change backend governance.

## Executive finding

The registered Director route renders `DirectorWorkspace` as its canonical experience. That workspace still presents an older operational taxonomy (Overview, Engineering awareness, Tasks & missions, Decisions, Strategic plans, Capabilities, Learning, Collaboration runs, Diagnostics). It loads useful Director feeds, but it does not present the v2 orchestration lifecycle as one connected operator journey.

The audit confirms that most v2 collaboration capabilities already exist inside the Director workspace: persisted collaboration runs, per-engine progress, follow-up exchanges, evidence provenance/comparison, disagreements, consolidated recommendation, and a governed recommendation-to-plan handoff. AI Chat is the advisory collaboration launch surface; Director is the read-only review and strategy handoff surface.

`NativeMissionRuntimePanel` already renders durable mission events, task assignments, engine progress, peer messages, evidence references, disagreements, budgets, approvals, execution, and recovery. However, the dependency graph was placed under Strategic Plans, and the runtime panel itself is task-feed-driven. The principal gap is **lifecycle composition and correct placement of existing capabilities**, not the absence of the six collaboration acceptance criteria.

## Contract-to-UI map

| v2 lifecycle / acceptance criterion | Existing frontend implementation | Alignment gap |
|---|---|---|
| Intelligence and consultation | AI Chat Director deliberation; Director engineering-awareness feed | Not surfaced as the Director's first-class entry workflow |
| Visual collaboration execution timeline | Director Collaboration tab and AI Chat active-run panel | Exists; make it discoverable from Mission Control |
| Live progress for each participating engine | Director Collaboration detail and AI Chat active-run panel | Exists; advisory consultation and durable mission progress must remain clearly distinguished |
| Engine-to-engine questions / responses | Director Collaboration detail and mission runtime peer messages | Both exist; preserve separate advisory and mission-journal provenance |
| Evidence provenance and disagreement | Director Collaboration detail and mission runtime evidence/disagreement register | Both exist; improve cross-stage navigation and provenance continuity |
| Consolidated recommendation and dissent | Director Collaboration detail, with recommendation-to-plan handoff | Exists; surface latest recommendation context on Mission Control |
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

## Backend contract gap discovered during implementation

The current backend exposes:
- `GET /missions/graph` for the workspace-filtered task dependency graph.
- `GET /missions/{mission_id}/orchestration/timeline` for a known mission's durable event journal.
- Governed admission and runtime mutation endpoints.

The backend mission-index contract is now authored in backend PR #618: `GET /missions` derives workspace scope from the authenticated request context, reads canonical workspace missions, and uses bounded pagination. Backend PR #621 adds the read-only Mission Control projection for workspace-native plan objectives and policy admission evidence. Both PRs remain separate from this frontend change and must be merged, migrated, and verified before the UI can observe the new workspace-native path in a live environment.

The frontend must not manufacture mission identities from task labels, query the database directly from the browser, or add an unscoped list query. It selects a mission from the authenticated backend index, then loads that mission's control projection, timeline, and task data independently. Until backend migrations 215-216 are applied, workspace-native plan/admission evidence is not expected to exist.

## Required UI invariants

- Collaboration and recommendations are advisory and must visibly show that they grant no execution authority.
- Strategic plan creation and verification do not admit missions or execute tasks.
- Mission admission is policy/risk based, not a universal human-approval gate. A workspace may explicitly pre-authorise bounded routine work for automatic admission; missing policy fails closed, and single/dual human approval applies only where policy requires it.
- The legacy strategic-plan path retains its existing separate approval scopes. Do not reuse or weaken that path for workspace-native policy admission.
- Workspace-native auto-admission creates `planned`, non-executable tasks. It does not grant execution authority, spawn agents, dispatch worker waves, or authorise external actions.
- Assignment, task execution, and external actions remain separate governed transitions. Until signed Director workload identity exists, mutating mission-runtime endpoints require a verified human workspace operator.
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
- Reuse the existing Director collaboration read model and detailed panels; do not duplicate the AI Chat consultation engine.
- Surface latest collaboration status and a direct evidence-review handoff on Mission Control.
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
