# Scheduler phase plan and observed status

This document records the Scheduler work as explicit phases. It separates what is delivered from what is blocked by the gateway contract. It is not a claim that scheduling is complete.

## Phase A — read-only calendar projection (delivered)

Evidence: `src/components/scheduler/SchedulerCalendar.tsx`, `SchedulerCalendarView.tsx`, `src/lib/schedulerCalendar.ts`, `scripts/phase165-scheduler-calendar-certify.mjs`.

- Month, week and agenda projections over declared cadence (`GET /schedule`), observed posts (`GET /posts`) and advisory optimal-time evidence (`GET /predictions/optimal-times`).
- Explicit timezone and DST semantics; invalid instants are not silently shifted.
- No mutation endpoint, no governed-command dispatch and no scheduling bypass.
- `test:p165` passes 32 checks.

## Phase B — schedule preview composer (delivered)

Evidence: `src/components/scheduler/ScheduleComposer.tsx`, `ScheduleComposerPanel.tsx`, `src/lib/scheduleComposer.ts`, `src/pages/Scheduler/index.tsx`, `scripts/phase167-schedule-composer-certify.mjs`.

- The operator chooses an observed brand, local date, local time and content/news type.
- The composer previews the candidate against the same timezone/DST rules as the calendar, same-brand/same-time cadence conflicts and the current-day brand cap reference.
- The candidate is rendered as `PREVIEW · NOT SCHEDULED`, is excluded from ICS and is never persisted.
- The lifecycle is shown as `UNDERSTAND → PREVIEW → ADMIT → EXECUTE → VERIFY`. Only the first two are active.
- The canonical command registry is evaluated. No scheduling command is advertised, so admission, execution and verification remain locked.
- No direct `PUT /schedule` mutation, no `runGovernedCommand`, no `dispatchGovernedCommand`, no mutation API and no optimistic claim.
- `test:p167` passes 48 checks.

## Phase C — governed admission and execution (blocked)

Required contract, none of which is currently advertised:

1. A workspace-scoped governed scheduling command, for example `posts.schedule`.
2. Role and scope authorization in the command registry.
3. Risk and policy evaluation before admission.
4. Idempotency key and an audit/evidence receipt.
5. A verified handler. The static manifest contains `PUT /api/v1/schedule` with `HANDLER_NOT_FOUND`; that route is not a governed command and is not used by this UI.

Until all five exist, the correct state is `UNAVAILABLE`, not a local optimistic schedule. Phase C must dispatch exclusively through the existing governed command pipeline. No UI-side mutation path may be added.

## Phase D — schedule lifecycle management (blocked)

Create, edit, pause and resume require separate governed commands with the same contract as Phase C, plus lifecycle-specific audit and idempotency. The current UI keeps these controls disabled. No local schedule state is fabricated.

## Phase order and boundaries

- A and B are reviewable now.
- C and D require backend contract work before frontend admission controls can be enabled.
- A preview is not a reservation, approval, admission or execution claim.
- The read-only calendar remains a projection; it is not a publication or health claim.
- No merge or deployment is part of this plan.
