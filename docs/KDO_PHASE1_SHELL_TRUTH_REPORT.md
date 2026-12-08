# KDO Phase 1 — Shell, Route Truth and Navigation

Status: **implemented and verified on `feat/elite-shell-phase1`.** No merge or deployment performed.

## Scope delivered

1. **Route truth on every page.** `RouteTruthBar` renders inside the main content region for the active route. It derives its label, level, data sources, actions and posture from the page registry and generated contract-alignment metadata. It does not probe the gateway.
2. **Explicit data posture vocabulary.** Every route is labelled as `AUTHORITATIVE AGGREGATE`, `BACKEND-BOUND`, `LEGACY MUTATION`, `LOCAL TOOL`, `NO ALIGNED CONTRACT` or `UNKNOWN ROUTE`. Unbound routes are not presented as live.
3. **Registry fallback.** When a route has no detailed alignment record, the bar uses the route's declared registry contract status instead of silently downgrading it to unbound. `OperatorContextBar` consumes the same route-truth source, so the two contract labels agree.
4. **Expandable evidence.** The bar discloses contract status, declared data sources, governed actions, contract notes and a runtime disclaimer.
5. **Navigation consolidation.** Level sections start collapsed; the active section expands automatically. Section counts are visible. Every page remains reachable through search, the section lists, and existing aliases.
6. **Contract posture in navigation.** Each visible page shows a small status dot for its contract posture with a tooltip. This makes 54 unaligned routes visible instead of silently assumed.
7. **Semantic token layer.** `src/styles/kdo-tokens.css` establishes the midnight/navy, cyan, turquoise, emerald, amber and grey palette plus line, surface, focus and motion tokens. New shell work consumes these tokens.
8. **Identity cleanup.** The sidebar's generic violet accents were replaced with cyan/slate. New shell files contain no violet/purple/fuchsia.
9. **Dead state removed.** Settings no longer declares cluster/region/rate-limit/zero-trust state that it never rendered or submitted.

## Files

- `src/components/system/RouteTruthBar.tsx`
- `src/lib/routeTruth.ts`
- `src/styles/kdo-tokens.css`
- `src/styles/route-truth.css`
- `src/styles/kdo-shell.css`
- `src/App.tsx` — mounts the bar in the main region
- `src/components/layout/Sidebar.tsx` — collapsed sections, counts, contract dots
- `src/pages/Settings/index.tsx` — dead state removed
- `src/index.css` — token and shell layers imported
- `scripts/phase160-shell-truth-certify.mjs`
- `package.json` — `test:p160`

## Verification executed

| Gate | Command | Result |
| --- | --- | --- |
| Shell truth certification | `npm run test:p160` | Passed: 117 routes, 47 aliases, truth bar wired |
| TypeScript | `npm run typecheck` | Passed |
| Production build | `npx vite build` | Passed (existing >500 kB chunk warnings only) |

`test:p160` additionally server-renders `RouteTruthBar` and asserts:
- dashboard shows `AUTHORITATIVE AGGREGATE`,
- `application-coverage` shows `NO ALIGNED CONTRACT`,
- an unregistered route shows `UNKNOWN ROUTE`,
- aliases resolve to canonical labels,
- the shell imports the truth bar and token layers,
- the new shell files contain no generic purple.

## Security and behaviour preserved

- No change to authentication, session freshness, workspace isolation, API client policy, command registry, approval flow, audit, reconciliation, or repository pinning.
- No route removed. All 117 registered routes remain resolvable.
- No backend or gateway contract changed.
- The truth bar is presentation-only and cannot grant authority or upgrade a route to healthy.

## Known limitations

- The bar reports source metadata, not runtime health. A `BACKEND-BOUND` label still does not prove the gateway route is live.
- The visual result was not screenshot-verified in this environment because the app requires an authoritative gateway session. The component is server-rendered in the certification test, and the production build is verified.
- Director still carries violet accents in deeper panels. That is intentionally deferred to the Mission Control/organism phases so this PR stays focused.
- Mobile truth-bar positioning is static (not sticky) below 768 px to avoid competing with the mobile header and drawer.
