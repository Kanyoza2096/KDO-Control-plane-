# KDO Command Center — Phase 2 publishing source truth (P168)

Status: review evidence. This document does not authorize a merge or deployment.

- Base: `integration/elite-phase1-5` at `bb435c4`
- Branch: `feat/publishing-core-truth-20261209`
- Scope: Phase 2 publishing core — Brands, Content Engine, Content Quality, Posts, Predictions and Social Accounts
- Change type: source-state hardening and palette coherence; no backend, gateway, auth or execution changes

## 1. Why this increment

The Phase 2 exit criteria require every mutation to map to a governed command, draft and publication to remain distinct, and Content Quality and Predictions to expose unavailable/unknown evidence instead of an empty or optimistic state. The audit found three concrete gaps:

| Module | Observed gap | Risk | Decision |
| --- | --- | --- | --- |
| Content Engine | Candidate and queue reads were coupled in one `Promise.all`; a failure cleared both collections. | One failed source could erase the other source's last observation and imply nothing was returned. | REBUILD the source layer; keep the page and governed commands. |
| Content Quality | Manual polling had no workspace generation guard, no source state, and swallowed errors through `console.error`. | A workspace switch or failed refresh could leave old quality records visible without a stale marker. | REBUILD the source layer around a workspace-scoped query. |
| Predictions | Forecast, confidence and optimal-time reads were combined into all-or-nothing loading/error flags; optimal times fell back to `getEngagementForecast`. | A missing optimal-time endpoint could be rendered as a forecast matrix, and one source failure could hide the others. | REBUILD source wiring; remove the fallback and expose three independent readouts. |
| Brands / Posts / Content Engine / Quality / Predictions | Residual violet/purple accents and green used for observed, quality-score and advisory states. | Palette and status semantics were inconsistent with the approved midnight/cyan system; green implied health for non-health evidence. | KEEP behavior; correct semantics and palette. |
| Campaigns | No workspace-scoped campaign CRUD, launch or attribution contract. | A campaign surface would be fabricated. | UNAVAILABLE — remains Phase 6; no UI added. |

## 2. Shared source-state contract

Added `src/lib/sourceState.ts` and `src/components/system/SourceReadout.tsx`.

The pure state derivation is explicit:

| Condition | State | Tone |
| --- | --- | --- |
| No workspace or source disabled | `UNAVAILABLE` | failure |
| First read unresolved | `LOADING` | caution |
| Read failed, no retained data | `ERROR` | failure |
| Read failed, retained data | `STALE` | caution |
| Confirmed zero records | `EMPTY` | caution |
| Recognized collection with records | `OBSERVED` | cyan |
| No usable count | `UNKNOWN` | neutral |

`readCollection` returns `null` for an unrecognized payload shape. It never converts an unknown shape into an empty array. `SourceReadout` shows the exact path, state, last successful read time and a source-specific detail. It does not use the verified-green tone for `OBSERVED`.

## 3. Module changes

### Content Engine

- Candidate and queue reads now use separate workspace-scoped `useBackendQuery` sources.
- One source failing does not clear the other source.
- A retained collection after a failed refresh is `STALE`.
- Candidate and queue records without a stable ID are omitted with an explicit disclosure; no synthetic IDs are generated.
- Mutations remain `content.candidate.stage` and `posts.create_draft` through `runGovernedCommand`.

### Content Quality

- Replaced manual `setInterval` polling with a workspace-scoped `useBackendQuery` source (`GET /quality/posts`, 5-second refresh).
- Removed silent `console.error` handling. The page now distinguishes `LOADING`, `OBSERVED`, `EMPTY`, `STALE`, `UNAVAILABLE` and `ERROR`.
- Selected post state is reset on workspace change and resolved against the current workspace's records.
- Records without a stable post ID are omitted with disclosure.
- Missing or invalid scores remain `UNKNOWN`; no score is invented.

### Predictions

- Forecast, confidence and optimal-time reads are three independent sources with three `SourceReadout` rows.
- Removed the `getOptimalPostingTimes() ?? getEngagementForecast()` fallback. A missing optimal-time endpoint is `UNAVAILABLE`, not a forecast matrix.
- Partial failure no longer collapses into one `errored` flag. Each source renders its own loading, error, stale or empty state.
- The header no longer claims `LIVE` from websocket state; it reports workspace binding and only shows accuracy when the confidence source is observed.
- `ConfidenceRadarCard`, `BestPostingTimesMatrix` and `EngagementPredictionsChart` no longer use purple/violet or green for non-health evidence. Peak and predicted states use cyan/amber.

### Brands and Posts

- Removed residual violet/purple icons and green status semantics for non-health values.
- Post list error copy now explicitly distinguishes "Posts could not be loaded" from a confirmed empty backend collection.
- Existing governed brand creation, draft creation, retry and delete paths are unchanged.

### Query hook

`useBackendQuery` now honors a caller's `enabled` flag while preserving authentication:

```ts
enabled: isAuthenticated && callerEnabled !== false
```

This prevents a workspace-absent page from issuing an unauthenticated read and keeps workspace-scoped cache invalidation intact.

## 4. Tests and observed results

Run against the final branch head before commit:

| Command | Result |
| --- | --- |
| `npm run typecheck` | exit 0 |
| `npm run lint` | exit 0 |
| `npm run test:p168` | PASS — 42 publishing source truth checks |
| `npm run test:p93` | PASS — 7 posts truth checks |
| `npm run test:p108` | PASS — 4 prediction confidence checks |
| `npm run test:p117` | PASS — draft composer/command alignment |
| `npm run test:p118` | PASS — brand truth and accessibility |
| `npm run test:p119` | PASS — knowledge accessibility/empty truth |
| `npm run test:p70` | PASS — live-data certification |
| `npm run test:p94` | PASS — 9 brand/knowledge checks |
| `npm run test:p132` | PASS — brand persistence/observability |
| `npm run test:p155` … `test:p163` | PASS — CI verify certifications |
| `npm run build` | exit 0 |

P168 covers:

- source-state derivation for disabled, loading, error, stale, empty, observed and unknown inputs;
- cyan for `OBSERVED` and no success-green for observation;
- unrecognized payload shapes returning `null`, not a false empty list;
- invalid timestamps rendering as `READ TIME UNKNOWN`;
- independent Content Engine candidate/queue sources and no clearing on failure;
- Content Quality workspace query, no manual polling, no silent error swallowing and stable-ID disclosure;
- Predictions three-source wiring, no forecast fallback and no all-or-nothing partial failure;
- no purple/violet in the audited publishing surfaces;
- authentication-preserving caller enablement in `useBackendQuery`.

## 5. Explicit non-claims

- No live authenticated gateway response was exercised in this increment.
- No production screenshots or responsive browser capture were produced; the changes are source-state and palette changes over existing responsive layouts.
- Campaigns remain unavailable. No campaign CRUD, launch, pause or attribution UI was added.
- Social Accounts remains backend registration, not browser OAuth. Its provider-ready state is only shown from an explicit backend response.
- No merge, deployment, repository mutation or execution bypass is authorized by this document.
- Green is not used for `OBSERVED`, quality scores, prediction peaks or advisory recommendations.
