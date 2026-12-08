# KDO Command Center — Forensic Audit and Phased Plan

Status: **audit complete; implementation not started in this branch.**
Repository: `Kanyoza2096/KDO-Control-plane-` · target branch `KDO` · audited commit `1260b398` (2026-12-08).
Evidence: `audit/route-inventory.json`, `audit/ROUTE_INVENTORY.md`, generator `scripts/forensic-route-inventory.mjs`, baseline typecheck/build output below.

This audit does not claim that a gateway route is live, that a backend command is admitted, or that a page is production-ready. It records what the frontend source actually declares, what it can reach, and what it explicitly marks unavailable.

---

## Baseline versioning and post-audit additions

The route inventory and every classification in this audit are tied to audited commit `1260b398`. The baseline snapshot is intentionally frozen at 117 registered routes. It must not be silently replaced with current-tree counts.

Post-audit route additions in the elite phase branches are recorded separately:

| Route | PR | Branch | Status |
| --- | --- | --- | --- |
| `command-intake` | #197 | `feat/elite-command-intake` | Post-audit addition; not in the 1260b398 baseline |
| `organism-intelligence` | #199 | `feat/elite-organism-intelligence` | Post-audit addition; not in the 1260b398 baseline |

The integrated tree contains 119 routes: the 117-route baseline plus these two documented additions. Any future regeneration must preserve `baseCommit`, `baseline` and `postAuditChanges` in `audit/route-inventory.json`, or publish a new explicitly versioned baseline.

---

## 1. Executive findings

The Command Center is not a greenfield shell. It is a large, security-conscious operator console with real governed-command plumbing, explicit truth language, a working design identity, and substantial page coverage. The main problems are **scale, duplication, and evidence fragmentation**, not absence of capability.

| Finding | Evidence | Consequence |
| --- | --- | --- |
| 117 registered routes, 113 page directories, 16 legacy routes | `src/pages/registry.tsx`, generated inventory | Navigation and review load are too high; operators cannot tell canonical from compatibility surfaces without reading code. |
| 54 routes have no backend-alignment record | `PAGE_CONTRACT_ALIGNMENT` has 63 entries for 117 routes | Contract posture is unknown on nearly half the surface. The UI cannot show an honest data posture on those routes. |
| 21 routes are static/stub surfaces; 19 of them are contract references with no live data | generated inventory | Several "governance" routes are explanatory contracts, not live evidence. They are honest in copy but not labelled at the route boundary. |
| 33 routes are partial: a data path exists but the contract is unbound or explicitly incomplete | generated inventory | These are the highest-value rebuild targets because capability exists but readiness is ambiguous. |
| `getPageContractSummary()` returns `NaN` for `local-tool` | reproduced with `tsx`: `{'local-tool': NaN}` | `BackendContractCoverage` displays an invalid contract count. This is a real truth defect, not cosmetics. |
| 30 CSS files, 6,670 lines, 274 `!important` declarations | `src/styles/*.css` | Visual changes require specificity archaeology; regressions are likely. Identity is preserved by layering, not by a stable token system. |
| 292 violet/purple/fuchsia references across 73 page files | `grep` over `src` | The requested cyan/turquoise/amber/grey identity is diluted by generic AI-purple accents, especially in Director. |
| 199 scripts under `scripts/`, zero UI test frameworks | `package.json` has no vitest/jest/playwright/testing-library | Verification is mostly source-scanning certification. Real component, route, permission and responsive behaviour is not automatically exercised. |
| Settings defines `clusterName`, `region`, `rateLimitPerSec`, `zeroTrust` but never renders or submits them | `src/pages/Settings/index.tsx` lines 35–39 | Dead state suggests editable cluster configuration that does not exist. |
| Six customer-capability routes share one 36 KB component and remain explicitly unbound | `CustomerCapability/index.tsx` exports 6 routes | This is an honest stub cluster, but it inflates route count and makes the product look broader than its verified backend. |
| No dedicated Campaigns, Publishing, Service Health, or Memory route | registry + grep | Requested modules are currently represented inside other pages or only as backend command vocabulary. Do not invent pages without contracts. |

### What is genuinely strong and must be preserved

- **Gateway-only browser transport.** `apiClient` refuses non-KCPG URLs and sends correlation, workspace and control-plane headers. The browser is a projector, not an authority.
- **Governed command pipeline.** `controlPlaneCommands.ts` performs authority checks, role/scope checks, live command advertisement checks, idempotency, confirmation, dispatch, reconciliation and lifecycle reporting. This is the correct spine for conversational intake.
- **Truth vocabulary already exists.** `AwaitingTelemetry`, `BackendTelemetryUnavailable`, `ModuleTruthBar`, `TruthStateBadge`, `EvidencePageChrome`, `SystemPulse`, `AuthorityStateBar`, and explicit `UNKNOWN` semantics are already in use.
- **Engineering repository binding UI is merged and must not regress.** PR #193 added repository binding; PR #194 redesigned the Engineering workspace. Both are merged into `KDO`.
- **Mission/Director depth.** Director already has strategic proposals, verification, governed admission, native mission runtime, collaboration, publishing operations, and Mission Control projection. It should be consolidated, not replaced.
- **Scheduler operational behaviour is real.** Per-brand immediate post triggering is workspace-guarded; schedule create/edit/pause/resume are explicitly unavailable rather than faked.

---

## 2. Audit method

1. Read the page registry, route aliases, shell composition, API client, command registry, session contract, workspace isolation, and the generated page-contract alignment.
2. Generated a deterministic inventory by scanning every registered page and its sibling files for:
   - named `api.*` calls and `useBackendQuery` usage,
   - governed command references,
   - explicit unavailable / not-bound language,
   - TODOs, direct `fetch`, local storage, and mock markers.
3. Classified each route conservatively:
   - **REAL** — registered file, named data path, authoritative/backend-bound contract, no detected mock marker.
   - **PARTIAL** — data path exists, but contract is unbound or notes disclose an incomplete capability.
   - **STUB** — no live data path. Static contract references are flagged separately.
   - **DUPLICATE** — legacy navigation surface retained for compatibility or consolidated by alias.
   - **UNAVAILABLE** — registered file cannot be resolved. None currently.
4. Reproduced the contract-summary defect directly.
5. Ran the existing baseline gates: `npm ci`, `npm run typecheck`, `vite build`.
6. Checked open PRs and branches before planning: **zero open PRs** at audit time; `KDO` was clean and up to date. The failed task `c2012f74` was not assumed to contain work.

### Baseline verification (executed)

| Gate | Command | Result |
| --- | --- | --- |
| Dependency install | `npm ci` | Passed (242 packages) |
| TypeScript | `npm run typecheck` | Passed |
| Production build | `npx vite build` | Passed, with existing >500 kB chunk warnings |
| Route inventory | `node scripts/forensic-route-inventory.mjs` | Passed; 117 routes resolved |

---

## 3. Route and capability inventory

The complete machine-generated inventory is in [`audit/ROUTE_INVENTORY.md`](./ROUTE_INVENTORY.md) and [`audit/route-inventory.json`](./route-inventory.json). It includes purpose, data sources, declared actions, contract posture, UX flags and source file for every route.

### Classification summary

| Class | Count | Meaning |
| --- | ---: | --- |
| REAL | 47 | Named data path and aligned contract; still requires runtime verification. |
| PARTIAL | 33 | Data path exists, but contract unbound or capability explicitly incomplete. |
| STUB | 21 | No live data path; 19 are static contract/reference pages. |
| DUPLICATE | 16 | Legacy navigation surfaces retained for compatibility. |
| UNAVAILABLE | 0 | All 117 registered routes resolve to a page file. |

### Canonical surface map

| Requested module | Current route(s) | Assessment |
| --- | --- | --- |
| Overview / Mission Control | `dashboard` (Mission Overview), `system-command-center`, `system-situation`, Director `MissionControlProjectionPanel` | Three authoritative-looking mission surfaces. Needs one primary timeline with explicit secondary graph/Director views. |
| Scheduler | `scheduler`, `workflows`, `workflowruns` | Real read paths; per-brand trigger is real; schedule mutation is honestly unavailable. Preserve behaviour. |
| Brands | `brands` | Backend-bound; governed brand creation. |
| Content / Publishing | `content`, `posts`, `quality`, Director `PublishingOperationsPanel` | Publishing is split across content/posts/Director. No dedicated Publishing route. |
| Campaigns | none | Backend command vocabulary exists (`affiliate.*campaign*`), no verified page contract. Do not invent a page. |
| AI Software Engineering | `software-engineering` | Real task creation and merged repository-binding UI; admission/execution remains backend-authoritative. |
| Swarm Runtime / Agents | `ai-fabric`, `workforce-operations`, `director` native runtime panels | Multiple overlapping agent surfaces. Consolidation candidate. |
| Governance / Approvals / Audit | `approval-workbench`, `security-governance`, `audit`, `governance-*`, `surface-authority` | Strong vocabulary; several static contract pages and legacy aliases. |
| Integrations | `integrations`, `connector-fabric`, `github`, `social`, `apimanager` | Real read surfaces; governed mutations for selected actions. |
| Service Health | `reliability-operations`, `servicedetail`, `system-situation` | No single "Service Health" route; health is spread across command surfaces. |
| Intelligence | `aichat` (Intelligence Nexus), `brain`, `council`, `metaengine`, `condition`, `ai-fabric`, `ai-control-plane` | Deep but fragmented. Organism view must distinguish configured/ready/running/degraded/failed/disabled/unknown. |
| Knowledge / Memory | `knowledge`, `knowledge-evidence-review` | No separate memory route; knowledge review is governed. |
| Analytics | `analytics`, `apianalytics`, `predictions` | Analytics is evidence-first and explicitly rejects synthetic series. Forecasts are separated in Predictions. |
| Workspace / Settings | `workspaces`, `settings`, `customer-settings` | `workspaces` is legacy; Settings has dead cluster state. |
| Mobile | Global shell + `MobileBottomNav` | Dedicated mobile nav exists, but route truth and mission/approval prioritisation are not mobile-first. |

### High-value PARTIAL/STUB clusters

1. **Command surfaces** — `system-command-center`, `system-situation`, `operational-command-surface`, `control-plane-convergence`, `application-coverage`. Strong UI, but contract records are missing or static.
2. **Governance contracts** — `truth-assembly`, `truth-decision-readiness`, `decision-context`, `governance-handoff`, `governance-outcome`, `evidence-lineage`, `surface-authority`, `claim-provenance`. Mostly static references. They should be grouped as a governance reference plane, not presented as live evidence.
3. **Certification / operations** — `certification-operations`, `promotion-operations`, `final-platform-certification`, `platform-certification`, `backend-integrity-operations`. Mixed read paths and static gates.
4. **Customer capability** — six routes share one unbound component. Keep them available for test/product mode, but do not present them as live customer operations.
5. **Legacy duplicates** — 16 legacy routes. Keep deep links working through aliases; remove them from primary navigation.

---

## 4. Capability-to-UI mapping (summary)

The full map is in the generated inventory. Key contract families:

| Capability family | Primary UI | Authority posture |
| --- | --- | --- |
| Command Center aggregate | `dashboard`, `architecture` | Authoritative read model. |
| Governed control commands | `CommandConsole`, `business-activation`, `failure-recovery-lab`, `scheduler`, `posts`, `content`, `rules`, `guardian` | KCPG command registry + role/scope/workspace checks. |
| Director strategy/mission | `director`, Director panels | Advisory proposal → verification → governed admission → task approval/execution. |
| Engineering tasks | `software-engineering` | Real task creation; repository binding and admission are separate governed steps. |
| Knowledge evidence | `knowledge`, `knowledge-evidence-review` | Read + governed indexing/review. |
| Analytics | `analytics`, `apianalytics` | Observed/derived only; no synthetic series. |
| Predictions | `predictions` | Forecast surface, explicitly separate from measurements. |
| Audit / security | `audit`, `security-governance`, `guardian` | Read-heavy; selected governed mutations. |
| Customer capability | `customer-*` | Explicitly unbound/local-draft in several routes. |

---

## 5. KEEP / REBUILD / CONSOLIDATE / DELETE

### KEEP (preserve behaviour and visual language)

- Gateway-only transport, workspace isolation, session freshness, authority state, command safety, idempotency and reconciliation.
- `SystemPulse`, `AuthorityStateBar`, `CommandAuthorityStatus`, `OperatorContextBar`, `ResilienceBanner`, `GlobalConfirmHost`, `ErrorBoundary`.
- Governed `CommandConsole` lifecycle.
- Director strategy studio, verification, admission and native mission runtime panels.
- Engineering task creation and merged repository-binding UI.
- Scheduler per-brand trigger and its explicit unavailable schedule mutations.
- Analytics evidence plane and Predictions separation.
- Existing dark midnight/navy + cyan identity and the `kdo-*` shell classes.

### REBUILD (keep capability, replace presentation/contract clarity)

- **Mission Control**: one authoritative timeline as the primary surface; organism graph secondary; Director conversation tertiary, all reading the same state.
- **Command surfaces**: unify `system-command-center`, `system-situation`, `operational-command-surface` around one situation contract instead of parallel dashboards.
- **Governance reference plane**: group static truth/lineage/authority pages under an explicit "Reference" mode with a persistent `STATIC CONTRACT · NOT LIVE` badge.
- **Settings**: remove dead cluster state; show only real session, workspace, theme, feature-flag and security controls.
- **Organism intelligence**: a single engine/agent inventory with verified purpose, readiness, health, dependencies and evidence, using the seven-state vocabulary.
- **Mobile**: awareness-first home, missions, approvals, alerts, Director conversation, evidence, safe intervention.
- **Design system**: consolidate the 30 CSS layers into a token layer plus intentional component layers; remove generic purple accents where they do not encode a real semantic.

### CONSOLIDATE (deliberate, alias-preserving)

- 16 legacy routes into their canonical destinations via `PAGE_ALIASES`.
- Six customer-capability routes into a single "Customer Capability (Test)" entry with tabs, retaining deep links.
- `ai-fabric` / `workforce-operations` / `workforce` into one agent/workforce surface with explicit runtime vs configuration tabs.
- `brands` + `social` + `integrations` + `github` into an "Integrations & Channels" workspace.
- `audit` + `security-governance` + `approval-workbench` into a governance/evidence workspace with separate tabs, not separate top-level routes.
- `reliability-operations` + `servicedetail` + `system-situation` into one service-health surface.

### DELETE (navigation only; preserve deep links)

No page component should be deleted in Phase 1. Remove duplicate **navigation entries** and mark legacy routes as compatibility-only. A later cleanup PR may delete dead page files only after a route-level regression test proves no deep link or in-app workflow depends on them.

---

## 6. Dependency-aware PR roadmap

Each phase is a separate feature branch and focused PR against `KDO`. No direct pushes to `KDO`. No merge or deployment without approval.

| Phase | Branch | Scope | Depends on | Acceptance evidence |
| --- | --- | --- | --- | --- |
| 0 | `audit/forensic-route-inventory` | This audit, generated inventory, contract-summary fix, inventory test. | none | `npm run typecheck`, inventory script, contract-summary assertion. |
| 1 | `feat/elite-shell-phase1` | Route truth bar on every page, shell/nav consolidation, design tokens, unified loading/empty/error/unavailable states, mobile shell. | Phase 0 | typecheck, build, route-truth component test, responsive checks. |
| 2 | `feat/command-intake-phase2` | UNDERSTAND → PREVIEW → ADMIT → EXECUTE → VERIFY intake over real governed commands; honest STOP/reconciliation. | Phase 1 | intent-mapping tests, authority-gate tests, no-dispatch-before-admission test, build. |
| 3 | `feat/mission-control-phase3` | Authoritative mission timeline, organism graph from real engine data, Director conversation linked to mission events. | Phase 1, Phase 2 | shared-state tests, evidence-expansion tests, build. |
| 4 | `feat/organism-intelligence-phase4` | Engine/agent inventory with seven-state readiness, dependencies, evidence, unavailable markers. | Phase 3 | contract tests for every state, no fabricated health. |
| 5 | `feat/modules-phase5` | Module-by-module transformation: Overview, Scheduler, Brands, Content/Publishing, Engineering, Governance, Approvals, Audit, Integrations, Service Health, Intelligence, Knowledge, Analytics, Workspace, Settings. | Phase 1–4 | per-module route tests, preserved feature checklist, build. |
| 6 | `feat/analytics-phase6` | Measurement vs forecast separation, source lineage, empty/estimated states. | Phase 5 | analytics contract tests. |
| 7 | `feat/mobile-phase7` | Awareness-first mobile home, missions, approvals, alerts, Director, evidence, safe intervention. | Phase 1–6 | responsive viewport checks, touch-target audit, accessibility checks. |

### Phase 0 deliverable in this branch

- `audit/KDO_ELITE_FORENSIC_AUDIT.md` — this document.
- `audit/ROUTE_INVENTORY.md` and `audit/route-inventory.json` — complete 117-route inventory and capability map.
- `scripts/forensic-route-inventory.mjs` — reproducible generator.
- `src/lib/pageContractAlignment.ts` — fix `local-tool` NaN in the summary.
- `scripts/phase159-route-inventory-certify.mjs` — regression test for inventory completeness and the summary defect.
- `package.json` — `test:p159` script.

### Explicitly not done in Phase 0

- No route removed.
- No page redesigned.
- No backend or gateway contract changed.
- No security, auth, workspace, approval or command behaviour changed.
- No claim that PARTIAL/STUB routes are live.

---

## 7. Security and governance assessment

Preserved and must remain preserved:

- **Authentication**: gateway session is authoritative; inactive sessions clear the projector.
- **Workspace isolation**: `requireWorkspaceContext`, workspace headers, and workspace/session matching checks.
- **Privileged access**: browser never calls Python/backend directly; KCPG is the only browser-facing authority boundary.
- **Permission checks**: role rank, scopes, workspace requirement and live command advertisement are checked before dispatch.
- **Action Kernel / approvals**: dangerous commands require explicit confirmation; transaction approval requires admin/owner authority.
- **Task revision/concurrency**: command intent identity, idempotency keys, in-flight guards, uncertain-dispatch handling.
- **Immutable repository commit pinning**: Engineering UI states that KDO pins the resolved commit SHA before admission.
- **Sandbox isolation**: failure injection is admitted only against bounded non-production targets.
- **Merge/release/deployment controls**: no UI action in this audit bypasses them.

Audit conclusion: the security spine is stronger than the presentation layer. Phase 1–7 must consume it, not reimplement it.

---

## 8. Honest limitations

- This audit was performed against the frontend source in a shallow clone. It cannot prove which gateway routes are deployed or healthy in any environment.
- "REAL" means a named data path and aligned contract; it is not a runtime health assertion.
- Several pages are static governance references. They are not deceptive in copy, but they lack a route-boundary label; Phase 1 should add that label.
- No UI test framework exists. Phase 1 should add lightweight, dependency-free route/component assertions before attempting broad visual rewrites.
- The failed task `c2012f74-20a6-46ec-810f-1d9b94cc9a0b` was not assumed to contain work. No open PRs existed at audit time.

---

## 9. Recommended first implementation cut

The safest high-value Phase 1 is:

1. **Route truth bar**: every route displays its registered label, level, contract posture, data sources and explicit `STATIC / UNBOUND / LOCAL TOOL` state. This directly satisfies "no unlabelled mocks" without touching page internals.
2. **Navigation consolidation**: keep all deep links, remove legacy routes from primary navigation, group by operator intent rather than five architectural planes.
3. **Design token layer**: introduce a single semantic token file for midnight/navy, cyan, turquoise, amber, grey, status tones and focus/motion; migrate new work to it. Do not attempt a risky 6,670-line CSS rewrite in one PR.
4. **State primitives**: one `AsyncState` component for loading/empty/error/unavailable with source and freshness, reused by new surfaces.
5. **Fix real truth defects**: contract summary NaN, dead Settings state, missing local-tool count.
6. **Add dependency-free tests**: route registry invariants, alias resolution, contract summary, and truth-bar rendering logic.

This cut preserves every working capability and makes the next phases reviewable.

## Post-audit route changes

This inventory reflects `KDO` at commit `1260b39` (117 registered routes).

- **Phase 1 (shell truth)** adds no routes.
- **Phase 2 (governed command intake)** adds `command-intake` with aliases `intake` and `commandintake`, bringing the registry to **118 routes and 49 aliases**. It is a new primary OWNER CORE route, not a replacement for any existing route.
- **Phase 3 (Mission Control hierarchy)** adds no routes.
- **Phase 4 (organism intelligence)** adds `organism-intelligence` with aliases `organismintel` and `readiness`, bringing the final registry to **119 routes and 51 aliases**.

After Phases 2 and 4 merge, regenerate the inventory with `node scripts/forensic-route-inventory.mjs` and rerun `npm run test:p159`. The 117-route figures in this document remain the accurate baseline for the audited commit and are not silently rewritten.
