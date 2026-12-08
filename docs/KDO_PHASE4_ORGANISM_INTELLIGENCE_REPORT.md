# KDO Phase 4 — Organism Intelligence Readiness

Status: **implemented and verified on `feat/elite-organism-intelligence`.** No merge or deployment performed.

## Outcome

A new `organism-intelligence` route provides one read-only readiness surface for:

- Director
- AI Brain
- OODA
- Content Engine
- Meta Engine
- Condition Engine
- Guardian
- Council
- Swarm Runtime
- Specialist Agents
- Connected Tools

Each card states the organism's verified purpose, readiness, observed activity, declared dependencies and evidence source. Each card links to its canonical route.

## Readiness rule

Readiness is derived only from explicit backend fields:

| Observed field | State |
| --- | --- |
| `healthy`, `ready`, `operational`, `nominal`, `online`, `ok`, `available`, `up` | `READY` |
| `running`, `active`, `executing`, `processing`, `in_progress`, `started` | `RUNNING` |
| `degraded`, `warning`, `warn`, `partial`, `impaired` | `DEGRADED` |
| `failed`, `error`, `critical`, `offline`, `down`, `unhealthy`, `blocked` | `FAILED` |
| `disabled`, `paused`, `stopped`, `inactive`, `off` or `disabled=true` / `enabled=false` | `DISABLED` |
| `configured`, `installed`, `registered`, `bound`, `certified` or `enabled=true` without health | `CONFIGURED` |
| No readiness field, unrecognized value, or no payload | `UNKNOWN` |

`ok=false` or an explicit `error` string maps to `FAILED`. Counts do not imply health. `enabled=true` is never promoted to `READY`.

## Activity and dependencies

- Activity chips show only numeric fields reported by the backend (`active_tasks`, `queue_depth`, `issues`, `engines`, `members`, etc.). String counts are ignored. Observed collection sizes are shown as counts but never imply health.
- A collection payload without a readiness field stays `UNKNOWN` with its record count.
- Dependencies are declared architecture relationships, labelled as declared. They are not health claims.
- Evidence shows the source path, `observedAt` when reported, and the top-level payload keys.

## Failure isolation

All eleven reads use `Promise.allSettled`. One unavailable source becomes `UNKNOWN` with `Source unavailable: …`; it does not take down the page or turn other cards green.

## Files

- `src/pages/OrganismIntelligence/index.tsx`
- `src/lib/organismReadiness.ts`
- `src/pages/registry.tsx` — `organism-intelligence`, aliases `organismintel` and `readiness`
- `src/lib/pageContractAlignment.ts` — backend-bound, read-only method list
- `src/components/layout/Sidebar.tsx` — intelligence navigation icon
- `scripts/phase163-organism-readiness-certify.mjs`
- `package.json` — `test:p163`

## Verification executed

| Gate | Command | Result |
| --- | --- | --- |
| Readiness certification | `npm run test:p163` | Passed: explicit state mapping, configuration-not-readiness, count handling, per-source isolation, route wiring |
| TypeScript | `npm run typecheck` | Passed |
| Production build | `npx vite build` | Passed (existing chunk-size warnings only) |
| Governed mutation regression | `node scripts/governed-mutation-certify.mjs` | Passed |
| Authority fail-closed regression | `node scripts/phase126-authority-fail-closed-certify.mjs` | Passed |

## Security and governance preserved

- Read-only page. No mutation method is listed or called.
- Uses the existing API client and workspace-scoped endpoints.
- No new endpoint, credential path or transport.
- No change to Guardian, Council, approvals, Action Kernel, audit or workspace isolation.

## Known limitations

- The page is an index, not a replacement for the canonical domain pages. Deep diagnosis remains on Director, Meta Engine, Condition Engine, Guardian and Council.
- Some surfaces may return nested payloads with a readiness field the current normalizer does not recognize. Those remain `UNKNOWN` rather than being guessed.
- The page refreshes every 30 seconds while mounted. It does not subscribe to realtime events.
