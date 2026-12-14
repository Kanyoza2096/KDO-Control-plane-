# KDO Operational Interaction Model

**Status:** canonical read-model integration on `KDO` (Mission Control)
**Principle:** Passive → Interactive → Ambient is a projection rule, not a new authority plane.

## 1. What this slice does

The Mission Control surface hosts one shared **Operational Activity / Ambient** instrument. It no longer aggregates six legacy endpoints in the browser. It reads the deployed canonical contract:

| Method | Path | Minimum role | Used for |
| --- | --- | --- | --- |
| GET | `/api/v1/operational-attention` | viewer | Main attention feed (items, sources, counts, pagination, provenance) |
| GET | `/api/v1/operational-attention/decision-queue` | operator | Unified decision queue referencing authoritative ids |
| GET | `/api/v1/operational-attention/recommendations` | viewer | Versioned Director recommendations (advisory only) |
| GET | `/api/v1/operational-attention/events` | viewer | Bounded cursor replay of attention events |

Backend contract source: `Kanyoza2096/AI-Automation-Platform@20118e0f` (`routes/operational_attention_routes.py`, `services/operational_attention*.py`, `docs/OPERATIONAL_ATTENTION.md`).

The workspace is derived by the backend from `require_auth_context`. The browser sends **no** `workspace_id` query parameter and exposes **no** workspace selector for these reads.

- **Passive / observe** — canonical items, per-source health, backend freshness, evidence fingerprints and response provenance.
- **Interactive / operate** — selecting an item exposes source, evidence, explanation, impact, recommended next step, the lifecycle the backend actually reported, and only the actions supported by existing governed helpers.
- **Ambient / anticipate** — bounded polling (20 s attention, 30 s queue/recommendations) and 15 s cursor replay for events. No websocket or push transport is claimed.
- **OODA feedback** — after a Director decision the surface shows a submitted/returned/failed result, refreshes authoritative reads, and never treats acknowledgement as completion.
- **Governance** — recommendation, approval, admission and execution stay separate. The read model declares `actionAuthorityGranted = false`.

## 2. Contract mapping (`OperationalAttention/v1`)

Strict parsers in `src/lib/operationalAttentionContract.ts` reject a payload whose schema or authority flags do not match the published contract. Missing fields are never guessed.

| Canonical kind | UI kind | Lifecycle rail |
| --- | --- | --- |
| `command_approval` | approval | yes (`AWAITING_APPROVAL`) |
| `command_execution` | execution | yes when a stage was reported |
| `command_reconciliation`, `outbox_reconciliation` | reconciliation | yes (`UNCERTAIN`) |
| `director_task` | approval when `approval_required`, otherwise execution | yes |
| `director_alert` | director alert | no (status only) |
| `meta_incident` | incident | no |
| `guardian_security_issue` | security | no |
| `situation_evidence_gap` | evidence gap | no |
| `director_recommendation` | Director advisory | no |

- `lifecycleApplicability = ACTIONABLE` maps to an applicable execution lifecycle only for command/task kinds. Incidents, alerts, security records, evidence gaps and recommendations render **status only**.
- `completionVerified` is always `null`: the canonical contract exposes `status`, not a verification outcome. The UI does not promote `succeeded` to “verified”.
- `freshness.state` is projected verbatim (`FRESH`, `AGING`, `STALE`, `EXPIRED`, `UNKNOWN`). Nothing is re-graded client-side.
- `source.system`, `source.authority`, `source.referenceTable`, `source.referenceId`, `evidence[].fingerprint` and `evidenceProvenance` are projected as observed. No field is synthesized.
- Text provenance is explicit: `BACKEND` when the text came from the response, `DERIVED` for deterministic next steps assembled from the observed state.
- `sources[]` health becomes the source strip: `LIVE` → OBSERVED (or EMPTY at zero records), `PARTIAL` → DEGRADED, `UNAVAILABLE` → UNAVAILABLE. A failed feed is never rendered as an empty feed.
- Pagination uses the backend cursor. “Load more” appends the next page; a refreshed head replaces retained tail pages so stale tails are not implied to be current.

## 3. Permission, freshness and authority gates

| Action | Gate |
| --- | --- |
| Director task approve / reject | `operator` or higher, ready command authority, workspace context, `FRESH` canonical freshness, a governed endpoint on the record, non-advisory, and a successful read (not STALE/ERROR/UNAVAILABLE) |
| Governed transaction approval | Not offered inline. The canonical item exposes the decision identity, not the transaction id required by `approveGovernedTransaction`. The item routes to the existing governed approval desk. |
| Evidence inspection | Read-only; available whenever the record exists |
| Navigation | Read-only; no command is dispatched |
| Recommendation | Advisory only; no approval action is ever rendered |

A 403 from the decision queue is rendered as **UNAVAILABLE / permission denied**, never as a system failure. A viewer session does not request the queue at all.

## 4. Mutation paths (unchanged)

- Director decisions use the existing `api.approveDirectorTask` / `api.rejectDirectorTask` helpers (the same calls the Approval Workbench uses).
- `approveGovernedTransaction(commandId, transactionId)` remains in `src/lib/controlPlaneCommands.ts` with its session, role, scope, workspace, live-advertisement and authority checks. It is still used by the governed execution/approval surfaces. The canonical read model does not become an action authority and adds no privileged direct call.
- The command composer remains deterministic: `interpretObjective` over the registered governed command registry, no model, no dispatch, handoff to Command Intake.

## 5. Events (bounded cursor replay)

`src/hooks/useAttentionEventReplay.ts` polls `GET /operational-attention/events` at 15 s, pauses on hidden tabs, and:

- advances the opaque cursor on a healthy replay;
- deduplicates by `eventId` and retains the latest 100 events;
- on `replay.gap` or `replay.staleCursor`, refetches the authoritative snapshot and resumes from the backend-provided cursor;
- on `400 invalid_cursor`, resets the cursor, refetches the snapshot and continues;
- on `403`/`401`, stops polling and renders UNAVAILABLE;
- pauses after two consecutive transport failures to avoid a request storm.

There is no websocket, push frame, or claim of realtime delivery for this surface.

## 6. What remains passive

- **Polling, not push.** No Socket.IO subscription exists for attention items.
- **No inline transaction approval.** Approval runs on the existing governed desk because the canonical read model does not expose a transaction id.
- **No reconciliation execution.** Uncertain records route to the reconciliation desk.
- **No mission admission from a recommendation.** Recommendations route to Director for review.
- **No conversational Director endpoint.** The composer is a deterministic handoff.

## 7. Deployment dependency (gateway allowlist)

The KCPG Gateway is the only browser-facing boundary. At `Kanyoza2096/KCPG-Gateway@KDO` commit `58107828` (2026-12-14) the BFF `READ_PREFIXES` allowlist in `src/routes/bff.js` does **not** include `/operational-attention`. Until the gateway adds that prefix, browser reads return:

```
403 {"error":"Control Plane endpoint is not exposed by the gateway"}
```

The surface classifies this as `gateway_not_exposed` → **UNAVAILABLE**, with an explicit message. It does not fabricate items and does not present the state as a system failure. The backend routes themselves are deployed and authenticated through `require_auth_context`; only the gateway exposure is pending. This is an external deployment change outside the KDO repository and outside this slice's constraints.

## 8. Verification

```bash
npm run test:p169   # operational interaction model, panel rendering, gates
npm run test:p170   # canonical contract, cursor replay, permissions, boundaries
npm run typecheck
npm run build
```

Both certification scripts are wired into the `verify` CI job.
