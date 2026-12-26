# Trace Explorer — audit and honest-state hardening (2026-12-26)

Status: **audit complete; UI made honest; full explorer deferred pending a
workspace-scoped trace store.**

This documents the Command Center side of the KDO Distributed Trace Explorer
request. The backend side is audited in
`AI-Automation-Platform/docs/DISTRIBUTED_TRACE_EXPLORER_AUDIT.md`. The short
version: the backend does not yet retain a queryable, workspace-scoped span
store, so a full explorer would either show nothing or fabricate spans.

## What was audited

The Command Center already had a `Traces` page (`src/pages/Traces/index.tsx`,
registered in `src/pages/registry.tsx` and bound to `getTracesRecent` via
`src/lib/pageContractAlignment.ts`). It calls `GET /traces/recent` through the
centralized API client. It is **not** the same thing as the Orchestration Graph
(`src/lib/orchestrationGraph.ts`), which renders component/dependency topology
from `/topology`; that page is topology, not execution traces.

Findings on the existing page:

| # | Finding |
| --- | --- |
| C1 | The data source (`GET /traces/recent`) is a Flask-era flat per-request step timer, not OpenTelemetry spans. It returns no `trace_id`/`span_id`/`parent_span_id`, so the page could not render a real parent/child waterfall. See backend doc §4. |
| C2 | The header showed a `LIVE · <age>` badge driven by WebSocket/connection state, but the page refetches on a 12-second poll. Polling is not streaming, so "LIVE" was an incorrect claim. |
| C3 | The empty/error states were generic; the page did not explain that no queryable store is wired, which invites the reader to assume the list is real-but-empty. |
| C4 | The "waterfall" rendered one flat bar per span with width relative to the max duration; it did not use parent/child depth or a shared time axis. |

The page already had no static span mocks, and it already handled loading, empty
and error states. That part was correct and is preserved.

## What this PR changes

Scope is deliberately the frontend truthfulness of an existing page, not a new
feature built on absent data.

- `src/lib/traceExplorer.ts` (new): pure presentation logic.
  - `normalizeSpan` / `normalizeSpanList`: parse real OTel-shaped payloads;
    never invent a duration, start time or span. Empty/malformed payloads yield
    an empty list, not placeholders.
  - `groupSpansByTrace`, `buildWaterfall`: order parents before children, assign
    depth from real parent edges, and place spans on a shared time axis with
    measured offsets. Orphans and cycles are appended, not dropped.
  - `deriveExplorerState`: `loading | error | empty | ready`, with real data
    winning over a transient refresh error so a failed poll does not blank a
    good snapshot.
  - `pollCadenceLabel`: returns `POLLED · 12s` — never `LIVE`.
  - `filterSpans`: free-text filter over service/operation/span/trace id.
  - `TRACE_STORE_ABSENCE_DETAIL`: states the absence is real, not simulated.
- `src/pages/Traces/index.tsx`: uses the module. The cadence badge is now
  truthful, the empty state explains the missing store, the waterfall indents by
  parent/child depth and positions bars on a shared axis, and a filter box and
  manual Refresh button are added. The `getTracesRecent` binding is unchanged so
  the page-contract alignment still holds.
- `src/lib/traceExplorer.test.ts` (new, 26 tests): loading/empty/error/ready
  states, non-live cadence label, snake_case and camelCase normalization, no
  fabricated values, parent-before-child ordering and depth, shared-axis offsets,
  proportional bars without start times, orphan/cycle handling, filter, and the
  absence copy.

## What is intentionally not done

The brief says to stop before a costly new service, paid dependency, broad
migration, or Grafana-coupled UI when no suitable store exists, and never to
fabricate trace data. So this PR does **not**:

- add a trace store, API proxy, collector or vendor integration;
- add mission/task/workspace ids to OTEL attributes (forbidden by the backend
  privacy contract, PR #945 acceptance criterion 8);
- wire the Orchestration Graph into this page (different concern);
- claim real streaming.

The renderer is built so it is correct **when** a real store exists; it is inert
today and says so.

## Next step

Decide the backend option (see backend doc §7-8). The smallest viable native
path is option C: a workspace-scoped mission-execution timeline from data the
Director already persists. A true OTEL waterfall needs option B: a durable span
store plus a protected `trace_id → mission → workspace` mapping. When either
lands, wire `getTracesRecent` (or its replacement) to it and add a live
end-to-end test against real rows.

## Verification

- `npx vitest run src/lib/traceExplorer.test.ts` → 26 passed.
- `npm test` → 117 passed (7 files).
- `npm run typecheck` → clean.
- `npm run build` → success.
- `npx eslint src/lib/traceExplorer.ts src/pages/Traces/index.tsx` → clean.
