# Command Center Operator Surface Audit

## Operating standard

Command Center pages should be useful operator surfaces, not passive dashboards. Each important page should expose the meaningful actions supported by an authoritative backend/KCPG contract, with workspace binding, role/scope checks, confirmation for consequential work, duplicate-dispatch protection, and a visible result/evidence state.

This does **not** mean adding mutation buttons to every page. A page must remain fail-closed where the backend only exposes projections or where its action executor is intentionally unavailable.

## Existing governed operator capabilities

| Surface | Existing operator capability | Current boundary / next improvement |
|---|---|---|
| Scheduler | Per-brand immediate post trigger; backend workspace ownership check | Schedule create/edit and pause/resume need complete workspace-scoped KCPG contracts and verified postconditions. Show live backend-reported job progress and outcome evidence. |
| Posts | Create draft, retry failed post as draft, delete draft, publish dry-run | Keep live publishing on the governed publish command and show reconciliation/provider receipt evidence. |
| Content Engine | Generate/stage topic candidates; create a workspace-scoped draft from a selected candidate | Candidate-to-draft action now uses `posts.create_draft`; it never publishes. Queue dispatch remains separate and requires a verified publishing contract. |
| AI Fabric | Create a workspace AI profile | Uses `ai_profile.create`; profile creation does not imply agent execution or model certification. |
| GitHub Connector | Launch a governed Guardian repository scan | Repository inventory stays observational; scan runs through `guardian.scan` and does not mutate repository contents. |
| Business Activation | Understand business, generate plan, provision workspace, extract/re-extract/confirm facts, read confirmed knowledge | Runtime activation remains blocked until readiness and activation command/postcondition are authoritative. |
| Director | Observe, plan, start/stop runtime, toggle capability, reset learning | Keep owner-only operations behind live session/role/scope checks and confirmation. |
| Autonomy / Reflexes | Circuit-breaker reset and governance mode change | Add a consolidated operator control surface with clear current mode, owner-only mode transitions, and verified results. |
| Knowledge Base | Submit knowledge through `knowledge.create` | Add record-level lifecycle actions only when corresponding backend commands exist; distinguish submitted from indexed/usable. |
| Circulation | Run health check and heal a selected blockage | Display before/after evidence and reconciliation outcome. |
| AI Engine | Governed AI chat | Keep chat scoped to the active workspace and make command outcomes visible. |

## Pages that must not receive invented write controls

- **Condition Engine:** health, baselines, experiments, and decisions remain read-only projections. The page now includes a workspace-authorized sample-event evaluation probe backed by the shared condition evaluator; it is explicitly read-only and never runs an action. Experiment deployment and decision-apply remain unavailable until a workspace-scoped, Council/policy-governed mutation contract and verified outcome are exposed.
- **Universal Switch / Workspace Action Activity:** the current page is an activity projection. Its backend contract does not expose physical actuator controls or electrical telemetry. Do not represent activity rows as switches or add pretend toggles. Rename the surface or its status treatment so “activity feed” is not confused with a live actuator panel.
- **Scheduler configuration:** the backend currently exposes a per-brand manual trigger and a global pause endpoint, but not a complete per-brand schedule create/update/resume contract. The manual trigger is enabled; configuration remains explicitly unavailable.
- **Task Queue:** explicitly pending Director tasks can be approved or rejected through the registered `director.task.approve` and `director.task.reject` governed commands. Generic task enqueue remains disabled because no generic task payload/ownership/idempotency contract is registered.
- **AI Workforce:** its current backend contracts are workforce/read-model projections. Do not add pause, takeover, delegation, budget or worker mutation controls without explicit Action Kernel commands.
- **GitHub Connector:** the current KCPG command registry has no repository sync, webhook, branch, PR or workflow mutation commands. The page now offers a governed Guardian scan of connected repositories; connector configuration and repository mutations remain unavailable.

## Current implementation slice

- Rule Builder creates and enables/disables workspace automation rules through `business_automation.rule.create` and `business_automation.rule.update`. Admin authority, explicit confirmation, idempotency and KCPG transaction verification are required before the UI reports a completed change.

- Task Queue exposes approve/reject only for records explicitly reported as pending and carrying a stable task ID. Both decisions require operator confirmation, use the existing governed KCPG commands, and refresh the queue; the UI does not infer downstream execution. Generic enqueue remains disabled.

- Condition Engine includes a backend-backed sample-event evaluation lab with bounded condition/event payloads, authenticated workspace ownership checks, and an explicit no-side-effects result. Experiment deployment and decision mutation remain unavailable.

- Content Engine exposes a governed per-candidate `Create draft` action; draft creation is workspace-bound and does not publish.
- AI Fabric exposes workspace-scoped AI profile creation through `ai_profile.create`.
- GitHub Connector exposes a governed Guardian scan against connected repositories; it does not claim repository write access.
- Universal Switch exposes governed circulation, Director observation and Guardian scan actions while retaining its truthful activity-feed boundary.
- Scheduler now distinguishes the enabled per-brand trigger from unavailable schedule configuration.
- Each brand card renders progress, current step, status, and topic only when supplied by the backend. Progress is labelled as backend-reported and is clamped for display; no local progress is fabricated.
- Existing authorization and confirmation behavior for manual post triggering is preserved.

## Delivery discipline

1. Discover the backend route and KCPG command descriptor before adding a control.
2. Verify workspace ownership, minimum role, required scopes, idempotency, and expected result.
3. Use the shared governed command runner for registered commands.
4. Confirm consequential actions and display accepted/queued/completed/failed/uncertain states truthfully.
5. If no supported contract exists, expose the missing contract clearly and keep the page useful with diagnostics, evidence, and refresh—not a fake button.
6. CI is not run while the repository CI quota is exhausted. Source-level review and post-merge file verification are still required.
