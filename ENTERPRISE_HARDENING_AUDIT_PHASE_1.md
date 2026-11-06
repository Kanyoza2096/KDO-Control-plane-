# Enterprise Hardening Audit — Phase 1

**Repository:** `Kanyoza2096/KDO-Control-plane-`  
**Baseline branch:** `KDO`  
**Working branch:** `codex/enterprise-hardening-phase-1`  
**Baseline commit:** `af58f162e8a8ab989b4ecbab234e0c81a246be6e`  
**Audit status:** Initial source-level review; not a production certification.

## Executive assessment

KDO has a substantial existing foundation. The repository contains a React 19/Vite operator application, a Node/Express server entry point, Supabase identity integration, Zustand state, TanStack Query, a central page registry, a dedicated System Command Center, and a large collection of domain and release certification scripts.

The architecture already establishes several sound control-plane principles:

- The backend is authoritative for operational state.
- Unknown, stale, partial, and failed observations must not be presented as healthy.
- The browser is an operator interface, not the authority for privileged execution.
- Sensitive commands must remain behind authentication, authorization, policy, approval, execution verification, and audit boundaries.
- Existing functionality should be evolved incrementally rather than replaced with mock screens.

This is a source review of selected files and repository metadata. It does not prove runtime behavior, deployment health, or production security.

## Verified baseline observations

| Area | Evidence observed | Assessment |
|---|---|---|
| Application stack | `package.json`: React 19, Vite 6, TypeScript 5.8, Express 4, Supabase JS, TanStack Query, Zustand | Modern foundation; dependency support and upgrade posture still need review |
| System command center | `src/pages/SystemCommandCenter/index.tsx` | Aggregates multiple backend sources and tracks provenance, freshness, and conflicting evidence |
| Mission Control | `src/pages/Dashboard/index.tsx` | Has observed-source rendering, topology/event surfaces, and governed action components |
| Navigation | `src/pages/registry.tsx`, `src/components/layout/Sidebar.tsx` | Central registry and five-level taxonomy exist; information architecture and duplication need a full inventory |
| Truth design | `ARCHITECTURE.md`, `src/lib/frontendTruth`, truth/provenance modules referenced by the command center | Strong documented principles; each implementation path needs contract and runtime tests |
| Release evidence | `scripts/phase121-...mjs` through `scripts/phase125-...mjs`, `P121_P125_UI_EXCELLENCE_REPORT.md` | Extensive static certification; report explicitly says these checks do not prove browser-rendered quality or live integration |
| CI | `.github/workflows/ci.yml` | Runs install, typecheck, auth, build, contract, domain, and chaos checks; workflow lacked explicit least-privilege permissions, concurrency policy, and job timeout |
| Branch governance | GitHub branch metadata for `KDO` | Branch reported as unprotected at audit time; protection requirements should be configured deliberately |

## Priority findings

### P0 — Protect the delivery path

1. Add least-privilege workflow permissions.
2. Cancel superseded CI runs for the same branch/PR and set a bounded job timeout.
3. Configure branch protection or a ruleset for the protected integration branch: required CI checks, pull-request review, and no force pushes.
4. Ensure production secrets are supplied by the deployment secret manager and never committed or printed in CI logs.

### P1 — Prove operational truth end to end

1. Define a common source envelope: source identity, observation timestamp, request/correlation ID, freshness limit, state, and error details.
2. Test stale, missing, malformed, contradictory, and partially unavailable sources.
3. Keep UNKNOWN distinct from zero, healthy, and empty.
4. Make every displayed operational metric traceable to its authoritative backend source.
5. Add browser-level tests for degraded states, reconnects, and operator workflows.

### P1 — Verify privileged command governance

1. Trace every privileged UI action to its backend route and policy enforcement point.
2. Verify server-side authorization for every request; hiding a button is not authorization.
3. Verify approval binding, replay/idempotency behavior, timeout semantics, execution receipts, and post-action verification.
4. Ensure failure or timeout never becomes a success toast or an assumed successful state.
5. Verify audit records are append-only or tamper-evident at the authoritative backend.

### P1 — Establish production observability and resilience

1. Instrument gateway and service boundaries with trace/context propagation.
2. Define service-level indicators and objectives from real measurements.
3. Verify structured logs, metrics, traces, alert routes, and incident ownership.
4. Exercise reconnect, retry, backpressure, rate-limit, and dependency-outage scenarios.
5. Define recovery objectives and test backup/restore procedures for stateful dependencies.

### P2 — Simplify the operator experience

1. Inventory all registered pages, legacy entries, experimental surfaces, and overlapping capabilities.
2. Design task-based navigation around command, intelligence, organism, operations, and governance.
3. Preserve deep links and stable page IDs while reducing duplicate destinations.
4. Add keyboard-first navigation, accessible focus management, responsive layouts, and reduced-motion support.
5. Measure bundle size and route-level performance before adding visual effects or new dependencies.

### P2 — Dependency and supply-chain assurance

1. Review direct and transitive dependency advisories and maintenance status.
2. Add dependency update automation and lockfile consistency checks.
3. Add secret scanning and dependency scanning in CI.
4. Pin third-party GitHub Actions to reviewed immutable commit SHAs.
5. Generate and retain a software bill of materials for production releases.

## Phase 1 changes

- Introduce this source-grounded audit and a sequenced remediation backlog.
- Harden the existing CI workflow with explicit read-only repository permissions, per-ref concurrency, and a finite job timeout.
- Preserve the existing test and build commands; do not claim that CI changes alone certify production readiness.

## Release acceptance gates

A release must not be described as enterprise-production-ready until all relevant gates have evidence:

- [ ] TypeScript checks pass.
- [ ] Production frontend and server builds pass.
- [ ] Authentication and authorization tests pass, including negative cases.
- [ ] Backend contract and governed-mutation tests pass.
- [ ] Browser end-to-end tests cover core operator journeys.
- [ ] Security scanning and dependency review have no unresolved release-blocking findings.
- [ ] Observability, alerting, and incident response are verified in the target environment.
- [ ] Backup/restore and recovery objectives are tested.
- [ ] Deployment rollback is exercised.
- [ ] Required CI checks and branch protection are enforced.

## Explicit limitations

- No application source behavior was changed in this audit document.
- No live backend, Supabase project, production deployment, or infrastructure was accessed.
- No CI job was executed from this connector session.
- Static certification scripts are not equivalent to runtime, browser, penetration, or load testing.
- Branch protection is a GitHub repository setting and is not changed by this source-code patch.

## Next engineering sequence

1. Complete a route/page and backend API inventory.
2. Map privileged commands from UI through gateway to policy and audit.
3. Establish a repeatable local/CI verification run and baseline performance measurements.
4. Add focused runtime and browser tests around the highest-risk operator journeys.
5. Then deepen Mission Control and System Command Center using only verified backend capabilities.


## Phase 2 — command authority review (2026-11-05)

A deeper source trace of `src/store/useStore.ts`, `src/lib/controlPlaneCommands.ts`, `src/lib/sessionContract.ts`, and `src/lib/apiClient.ts` identified an unsafe frontend session projection:

- A missing gateway role was defaulted to `owner`.
- Missing scopes were defaulted to wildcard and administrative scopes.
- The local projector set authentication/authorization true even when the session status was inactive.
- A missing workspace could inherit a previous workspace or a hard-coded workspace ID.
- The local command role-rank map also included `species: 100`, although `species` is a command-center scope, not a gateway identity role.

These were unsafe client-side defaults. This finding does **not** establish that KCPG itself accepted an unauthorized command; gateway-side enforcement must be independently tested.

### Remediation committed on the working branch

1. Session authentication now follows only an explicit `status === 'active'`.
2. Only the gateway role vocabulary (`viewer`, `operator`, `admin`, `owner`) is accepted for the local role projection.
3. Missing/invalid roles map to viewer presentation and cannot establish authorization.
4. Missing scopes remain empty; no wildcard or administrative scopes are manufactured.
5. Local authorization requires an active session, a recognized role, and at least one authoritative scope.
6. Workspace context is taken only from the active session; it is not inherited or hard-coded during session hydration.
7. The role-rank map no longer treats the `species` scope as a privileged identity role.
8. Added P126 static regression certification and wired it into release certification and CI. CI also now runs the governed-mutation boundary check.

### Verification boundary

The source changes have been committed to the working branch and are included in the draft PR. GitHub Actions has started a CI run for the updated branch. Until that run completes, the new regression and existing build/typecheck checks remain pending. This remediation is a frontend fail-closed correction; it is not a substitute for gateway authorization tests, negative integration tests, penetration testing, or production security review.


## CI evidence update

A GitHub Actions run on the working branch executed the two independent static security checks successfully:

- Governed-mutation boundary certification: **5/5 checks passed**.
- P126 authority fail-closed certification: **10/10 checks passed**.

The application verification job also exposed a pre-existing TypeScript debt that prevents the full quality pipeline from reaching later steps. The observed compiler output includes unresolved `react-router-dom` imports, JSX components inferred to return `void`, duplicate identifiers, invalid component props, incompatible domain types, missing store bindings, and an existing Zustand persist typing error. These failures span files outside the focused session-authority patch; the same persist invocation shape is present on the baseline `KDO` branch.

To avoid hiding independent evidence behind the first failing job, CI has now been separated into:
- application typecheck/build,
- auth/contracts/domain/chaos checks,
- governed-mutation and P126 security regression checks.

The security regression job has passed on its observed run. The newly separated contract job and the latest application verification run must complete before their outcomes can be reported. The repository is **not yet build-certified**.


### Latest CI run on the reviewed branch head

GitHub Actions run `42096643443` completed the following jobs:

- **contracts:** PASS — `npm ci`, authentication certification, contract certification, KCPG domain certification, and chaos certification all completed successfully.
- **security-regression:** PASS — governed-mutation certification and P126 both completed successfully.
- **verify:** FAIL — TypeScript reported 83 compiler diagnostics; the build step was skipped because typecheck is a required preceding step.

The 83 diagnostics span many pre-existing application modules and contract mismatches (including app shell/store selectors, dashboard components, Director, Council, Guardian, Settings, Workforce, and several API/domain contracts). The modified session-authority block itself did not appear among the compiler diagnostics. A separate baseline comparison of the affected files is still required before every diagnostic can be formally labelled pre-existing.

**Release status:** security static checks and the auth/contracts/domain/chaos suite pass; application typecheck/build remains blocked. Do not merge this PR as a production release until the typecheck backlog is repaired and the build succeeds.


## Verification update — 2026-11-05

The original `KDO` baseline commit `af58f162e8a8ab989b4ecbab234e0c81a246be6e` was independently checked in GitHub Actions run `41663136727`. It already produced the same 83 TypeScript diagnostics initially observed on the hardening branch. The diagnostics therefore predated the session-authority changes.

The branch was then repaired without disabling TypeScript checks or excluding source files:

- Corrected API imports/exports and workspace-context typing.
- Fixed JSX return behavior, React fragment imports, duplicate imports, activity-event shapes, and contract/property mismatches.
- Aligned incident, council, and event-envelope types with the actual data contracts.
- Added `react-router-dom@6.30.1`, `react-router@6.30.1`, and `@remix-run/router@1.23.0` to both the declared dependencies and lockfile.

### Latest clean-install verification

GitHub Actions run `42099921208` on head `da7e46deb00b6daf844f6c2501d6b38e9d108542` completed successfully:

- `npm ci`: PASS
- `npm run typecheck`: PASS
- `npm run build`: PASS
- Contracts job (auth, contracts, KCPG domain, chaos): PASS
- Security-regression job (governed-mutation and P126): PASS

The clean install reported **8 dependency vulnerabilities: 1 moderate, 6 high, and 1 critical**. These have not been auto-fixed. A targeted dependency audit and compatibility review are required before production release; blanket `npm audit fix` is intentionally avoided.

### Remaining verification limits

A successful frontend build and static CI suite do not establish gateway authorization correctness or production readiness. No live KCPG negative authorization probe, browser end-to-end run, penetration test, production deployment, infrastructure test, or recovery exercise has been performed. The KCPG gateway remains the authoritative execution boundary and still requires independent security verification.

**Updated release status:** TypeScript, production build, contracts, and static security regression checks pass on the reviewed branch head. Dependency vulnerabilities and gateway/runtime security verification remain release blockers.
