# Scheduler phase plan and observed status

This document records the Scheduler work as explicit phases. It separates what is delivered from what remains blocked by a backend contract. It is not a claim that recurring schedule lifecycle management is complete.

## Phase A — read-only calendar projection (delivered)

Evidence: `src/components/scheduler/SchedulerCalendar.tsx`, `SchedulerCalendarView.tsx`, `src/lib/schedulerCalendar.ts`, `scripts/phase165-scheduler-calendar-certify.mjs`.

- Month, week and agenda projections over declared cadence (`GET /schedule`), observed posts (`GET /posts`) and advisory optimal-time evidence (`GET /predictions/optimal-times`).
- Explicit timezone and DST semantics; invalid instants are not silently shifted.
- No mutation endpoint, no governed-command dispatch and no scheduling bypass.
- The current day is marked with a small cyan pulse and `TODAY` label in Month view, and a compact pulse in Week and Agenda headers. It is a current-day marker only, not a health, activity or publication claim.
- `test:p165` passes 33 checks.

## Phase B — scheduled-post preview composer (delivered)

Evidence: `src/components/scheduler/ScheduleComposer.tsx`, `ScheduleComposerPanel.tsx`, `src/lib/scheduleComposer.ts`, `src/pages/Scheduler/index.tsx`, `scripts/phase167-schedule-composer-certify.mjs`.

- The operator chooses an observed brand, local date and local time for a one-off content scheduled post.
- The composer previews the candidate against the same timezone/DST rules as the calendar, same-brand/same-time cadence conflicts and the current-day brand cap reference. Conflicts and capacity are advisory, not admission decisions.
- The candidate is rendered as `PREVIEW · NOT SCHEDULED`, is excluded from ICS and is never persisted by the preview.
- The lifecycle is shown as `UNDERSTAND → PREVIEW → ADMIT → EXECUTE → VERIFY`. ADMIT is active only when the live KCPG registry advertises `posts.schedule`.
- The composer reads live advertisement through `api.getControlCommands()`. It does not use a static allowlist as proof of availability.
- No direct `PUT /schedule` mutation, no `fetch`, no `dispatchGovernedCommand`, no mutation API and no optimistic claim.
- `test:p167` passes 66 checks.

## Phase C — governed one-off scheduled post (delivered)

Evidence: KCPG `contracts/control-plane-command-registry.v1.json`; KCPG `tests/services/commands.test.js`; Python `api/routers/posts.py`, `services/scheduled_post_scope.py`, `tests/test_scheduled_post_brand_scope.py`; KDO `ScheduleComposerPanel.tsx`, `ScheduleComposer.tsx`, `src/lib/controlPlaneCommands.ts`.

- `posts.schedule` is a KCPG governed command: low risk, `operator` minimum role, scopes `control.write` and `posts.write`, workspace required, `http_success` verification.
- It maps to the existing `POST /api/v1/posts` durable `scheduled_for` path. That path creates a queued `scheduled_posts` record and audit entry; it does not publish immediately. The scheduler later drives the canonical publish/outbox pipeline.
- The Python route rejects a `brand_id` that does not belong to the authenticated workspace before creating the scheduled post.
- KCPG enforces role, scopes, workspace authorization, idempotency and a durable command transaction. The command body allowlist excludes `state`, `risk_level`, `decision_id` and `idempotency_key`; KCPG applies `state=publish` and `risk_level=low`, so the command cannot be turned into immediate publication. The composer dispatches only through `runGovernedCommand` and reports the authoritative `scheduled_post_id`, transaction id, lifecycle and verification state.
- The composer distinguishes queued, uncertain and failed outcomes. A queued post is not a publication claim.
- The static `PUT /api/v1/schedule` route still returns 501 / `HANDLER_NOT_FOUND`. It is not a governed command and is not used.
- One-off news scheduling is not represented by the backend contract; the composer is content-only.

## Phase D — recurring cadence lifecycle management (blocked)

Create, edit, pause and resume for a brand's recurring cadence require separate governed commands with explicit audit, idempotency and scheduler-refresh semantics. The current UI keeps the **Create schedule** control disabled. No local schedule state is fabricated.

The missing backend contract includes:

1. A workspace-scoped recurring-cadence command distinct from `posts.schedule`.
2. Validation for timezone, content hours, news hours, maximum posts per day and intervals.
3. Persistence to the authoritative brand schedule plus a scheduler refresh path.
4. Role/scope/risk authorization and an audit/evidence receipt.
5. A verified handler. `PUT /api/v1/schedule` currently returns 501, so it cannot be used.

## Phase order and boundaries

- A, B and C (one-off scheduled post) are reviewable now.
- D requires backend contract work before recurring create/edit/pause/resume controls can be enabled.
- A preview is not a reservation, approval, admission or execution claim.
- A queued scheduled post is a durable intent, not a publication claim.
- The read-only calendar remains a projection; it is not a publication or health claim.
- No merge or deployment is part of this plan.
