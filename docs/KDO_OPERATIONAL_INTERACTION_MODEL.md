# KDO Operational Interaction Model

**Status:** implemented slice on `KDO` (Mission Control)
**Principle:** Passive → Interactive → Ambient is a projection rule, not a new authority plane.

## 1. What this slice does

The Mission Control surface now hosts a shared **Operational Activity / Ambient** surface. It is one operational instrument, not another dashboard:

- **Passive / observe** — projects real backend records: governed transactions, Director tasks and alerts, Meta incidents, outbox reconciliation items, Guardian issues, situation evidence gaps and the Director mission-control advisory recommendation.
- **Interactive / operate** — selecting an item exposes its source, evidence, explanation, impact, recommended next step, the lifecycle the backend actually reported, and only the actions supported by existing APIs.
- **Ambient / anticipate** — the same surface is the single entry point for Director advisory recommendations and operational attention. It refreshes on a bounded polling interval and exposes explicit source states.
- **OODA feedback** — after an action the surface shows a submitted/returned/failed result, refreshes authoritative reads, and never treats acknowledgement as completion.
- **Governance** — recommendation, approval, admission and execution are separate states. The browser never calls privileged backend endpoints directly; all reads use `apiClient` and all mutations use existing governed helpers.

## 2. What is genuinely wired

| Capability | Endpoint / helper | Notes |
|---|---|---|
| Situation evidence gaps | `GET /command-center/situation` | Every failed, stale or unavailable source becomes an evidence-gap item. Critical sources are marked critical. |
| Governed transactions | `GET /commands/transactions/recent?limit=24` | Normalises `phase`, `risk`, `verification.action_status`, `verification.outcome` and `verification.evidence`. |
| Transaction approval | `approveGovernedTransaction(commandId, transactionId)` | Reuses the existing KCPG approval path, which revalidates session, role, scopes, workspace, live advertisement and authority. |
| Transaction evidence | Existing investigation workspace + `GET /commands/{command}/transactions/{transaction}/evidence` when opened | Read-only drill-down. |
| Director tasks | `GET /director/tasks` | Pending, approval-required, flagged, failed, blocked and executing tasks become attention items. |
| Director task decision | `api.approveDirectorTask` / `api.rejectDirectorTask` | Same calls used by the Approval Workbench. KCPG remains authoritative. |
| Director alerts | `GET /director/alerts?limit=20` | Active alerts only; severity is projected from the backend. |
| Meta incidents | `GET /meta/incidents` | Unresolved incidents only; detection is not diagnosis. |
| Outbox reconciliation | `GET /outbox/{workspaceId}?limit=100` | Uncertain / reconciliation-required / failed rows route to the reconciliation desk. No reconciliation command is dispatched from the surface. |
| Guardian issues | `GET /guardian/issues` via the situation aggregate when present | Active security issues route to Guardian. |
| Director advisory recommendation | `GET /director/missions/{missionId}/control` | The mission-control `recommendation` block is projected as advisory only. It never exposes an approval action. |
| Natural-language command area | Existing `interpretObjective` + `listGovernedCommands` | Deterministic keyword matching over the registered governed command registry. No model is called. Handoff pre-fills Command Intake; nothing is dispatched. |

### Lifecycle mapping

The surface maps only what the backend exposes:

`proposed → awaiting_approval → authorised → queued → running → verifying → completed`

with terminal `failed`, `cancelled`, `uncertain`, `blocked`.

- Unmarked stages are rendered as **not reported**, never inferred.
- `completionVerified` is `true` only when the backend explicitly confirms the outcome; `false` when completion is reported without explicit verification; `null` otherwise.
- Incidents, alerts, evidence gaps and recommendations are marked `lifecycle.applicable = false` so an incident status is never mistaken for action execution.

### Permission and freshness gating

- Transaction approval requires `admin` or `owner`, a ready command authority, a workspace, and a fresh source.
- Director task decisions require `operator` or higher, a ready command authority, a workspace, and a fresh source.
- Stale, errored or unavailable sources disable decision actions and explain why.
- Read-only navigation and evidence inspection remain available where the record exists.
- Disabled actions always render the reason; no action is hidden without explanation.

### Text provenance

Every explanation, impact and recommendation carries an origin tag:

- `BACKEND` — the text was present in the authoritative response.
- `DERIVED` — deterministic factual next step assembled from the observed lifecycle. It is not Director intelligence and does not claim confidence.

No confidence, progress percentage, health score or success state is generated by this surface.

## 3. What remains passive

- **Polling, not push.** The surface uses bounded `useBackendQuery` intervals. It does not yet consume a dedicated attention/recommendation realtime topic.
- **Director recommendations are read from mission control.** There is no proactive `director.recommendation.created` event stream and no recommendation inbox endpoint.
- **No conversational Director endpoint.** The command area is intentionally a deterministic intake composer. It hands off to the existing Command Intake page; it does not call a model or invent an intent.
- **No automatic mission admission.** Recommendations route to the Director surface for review. They do not create strategic plans or missions.
- **No reconciliation execution.** Uncertain outbox items route to the reconciliation desk; the surface does not dispatch a reconciliation command without the operator's explicit action there.
- **No cross-source deduplication beyond stable item ids.** The same underlying issue may appear in more than one source until the backend supplies a canonical attention id.

## 4. Exact backend / API / realtime gaps for ambient Director behaviour

1. **Canonical attention aggregate**
   `GET /command-center/attention` (or a `situation.attention` extension) returning stable items with:
   `attention_id`, `kind`, `severity`, `title`, `summary`, `source`, `observed_at`, `evidence_refs`,
   `explanation`, `impact`, `recommended_next_step`, `recommendation_origin`, `lifecycle`,
   `permissions`, `actions`, `expires_at`.
   This removes client-side shape guessing across Director, Meta, Guardian and outbox payloads.

2. **Director recommendation contract**
   A first-class recommendation record with:
   `recommendation_id`, `mission_id`, `status`, `headline`, `rationale`, `impact`, `confidence` (optional),
   `evidence_refs`, `proposed_mission`, `admission_required`, `recommendation_is_not_admission`,
   `created_at`, `expires_at`.
   A read endpoint and a realtime topic (`director.recommendation.created` / `updated`) are required for proactive ambient behaviour.

3. **Realtime attention events**
   Socket.IO topics such as `attention.item.created`, `attention.item.updated`, `attention.item.resolved`
   with `attention_id`, `sequence`, `observed_at`, `source`, `lifecycle` and `evidence_refs`.
   The existing realtime contract needs explicit subscription topics, sequence numbers and resume-from-offset for reliable ambient delivery.

4. **Transaction lifecycle events**
   A `transaction.state.changed` event carrying the authoritative phase and verification outcome. The existing `command.result` event is useful but does not cover every queued/running/verifying transition.

5. **Conversational command intent endpoint**
   If a conversational command surface is required beyond deterministic intake, the backend must expose a governed intent endpoint, for example
   `POST /command-center/command-intent`, which returns a proposed intent, candidate registered command, missing fields and admission gates — **not** execution. Until that contract exists, the UI must not invent a chat endpoint.

6. **Unified decision queue**
   A single workspace-scoped decision queue with stable ids across Director tasks, governed transactions and approvals, so the UI does not merge three different payload shapes to answer “what needs a decision now?”.

7. **Source freshness metadata**
   `observed_at`, `stale_after_ms` and `evidence_fingerprint` on every attention source. The current surface falls back to client fetch time when the backend does not supply an observation time.

## 5. Governance boundaries preserved

- Intelligence and recommendations never grant execution authority.
- A recommendation is not approval, admission, or execution.
- Approval is not execution.
- Accepted, queued or acknowledged is not completed.
- Failed, stale, unavailable and unknown are valid states.
- The browser does not call privileged backend endpoints directly; KCPG remains the authority boundary.
- No feature flag, production policy, autonomy mode or approval policy is changed by this slice.

## 6. Verification

- `npm run test:p169` — operational interaction certification (model, permission gating, lifecycle, evidence and source states, panel rendering, static boundary checks).
- `npm run typecheck`
- `npm run build`

The certification script is also wired into the `verify` CI job.
