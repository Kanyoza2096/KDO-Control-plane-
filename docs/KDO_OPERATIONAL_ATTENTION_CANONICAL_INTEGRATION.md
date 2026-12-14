# Operational Attention — canonical integration (Mission Control)

**Backend:** `Kanyoza2096/AI-Automation-Platform`, staging merge `20118e0f84351f864b86611f9180f1beb5073772` (PR #759).
**Frontend:** `Kanyoza2096/KDO-Control-plane-`, branch `KDO`.

## 1. What changed

Before this slice, `OperationalAttentionSurface` assembled its feed from six independent legacy reads (`/command-center/situation`, `/commands/transactions/recent`, `/director/tasks`, `/director/alerts`, `/meta/incidents`, `/outbox/{workspace}`, `/director/missions/{id}/control`). Every source shape was parsed in the browser and the same record could appear more than once.

Now the feed is built from the canonical read model only:

```
GET /api/v1/operational-attention?limit=100[&cursor=…]
GET /api/v1/operational-attention/decision-queue?limit=100      (operator+)
GET /api/v1/operational-attention/recommendations?limit=50
GET /api/v1/operational-attention/events?limit=100&cursor=…     (bounded replay)
```

Legacy aggregation code (`buildOperationalAttention` and its per-source parsers) was removed. `src/lib/operationalAttention.ts` now holds the view-model types and pure predicates; `src/lib/operationalAttentionContract.ts` parses and maps the canonical wire shapes.

## 2. Files

| File | Role |
| --- | --- |
| `src/lib/operationalAttention.ts` | View-model types, role rank, lifecycle mapping, filter predicate |
| `src/lib/operationalAttentionContract.ts` | Strict parsers, failure classification, canonical → view-model mapping, projection assembly |
| `src/lib/operationalAttentionQuery.ts` | Bounded query construction (never emits a workspace selector) |
| `src/lib/operationalAttentionEvents.ts` | Pure event replay reducer (append, dedupe, gap/stale reset) |
| `src/hooks/useAttentionEventReplay.ts` | Bounded cursor polling with pause/stop conditions |
| `src/components/operations/OperationalAttentionSurface.tsx` | Canonical queries, pagination, actions, refresh |
| `src/components/operations/OperationalAttentionPanel.tsx` | Layout, filters, detail, source strip, pagination row, provenance |
| `src/lib/apiClient.ts` | Four canonical read methods |
| `scripts/phase169-operational-attention-certify.mjs` | Interaction model, rendering, gates |
| `scripts/phase170-operational-attention-canonical-certify.mjs` | Contract, cursor replay, permissions, boundaries |

## 3. Contract rules enforced client-side

- A response whose `schema` is not the published value is rejected. No field is guessed.
- A response or item with `actionAuthorityGranted !== false` is rejected.
- A decision queue response or entry with `secondApprovalAuthorityCreated !== false` is rejected.
- A recommendation whose `advisoryOnly !== true`, whose `executionSemantics` claims any authority, or whose collection is not advisory is rejected.
- An event whose `actionAuthorityGranted !== false`, or a feed whose `authority.readOnly !== true`, is rejected.
- Cursor failures (`400 invalid_cursor`) reset the cursor and refetch the snapshot.
- A 403 is classified as permission or gateway-exposure (`UNAVAILABLE`), never as a system failure.
- A failed refresh keeps the retained snapshot but marks every item `STALE`, disabling decisions.

## 4. Authority boundaries

- Recommendation ≠ approval ≠ admission ≠ execution.
- The canonical read model is not an action authority.
- Director task decisions use the existing `api.approveDirectorTask` / `api.rejectDirectorTask` governed helpers.
- Transaction approval still uses `approveGovernedTransaction`, unchanged, on the governed surfaces. The canonical item exposes `decisions/{decision_id}` and, when linked, the intent endpoint; it does not expose the transaction id that the existing approval helper requires, so the surface routes to the governed desk instead of inventing an identity.
- No `workspace_id` is sent. No privileged direct call was added.
- The command composer is unchanged: deterministic interpretation, no model, no dispatch.

## 5. Known external dependency

The KCPG Gateway BFF allowlist (`src/routes/bff.js`, `READ_PREFIXES`) at `KCPG-Gateway@KDO` commit `58107828` does not include `/operational-attention`. Browser reads therefore return:

```
403 {"error":"Control Plane endpoint is not exposed by the gateway"}
```

The surface renders this as **UNAVAILABLE** with an explicit “deployment allowlist gap, not a system failure” message. Adding the prefix to the gateway allowlist is required for live rendering and is outside the KDO repository and outside this slice's constraints (no backend, policy, or production flag changes).

## 6. Verification evidence

| Command | Result |
| --- | --- |
| `npm run test:p169` | pass — 130 checks |
| `npm run test:p170` | pass — 128 checks |
| `npm run typecheck` | pass |
| `npm run build` | pass (existing chunk-size warning only) |

CI: `.github/workflows/ci.yml` `verify` job runs `test:p169`, `test:p170`, `typecheck`, `build`.
