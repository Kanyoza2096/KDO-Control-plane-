# KDO Platform Experience Upgrade — Phase 1

## Objective
Elevate the Command Centre and specialist operator workspaces to a consistent, enterprise-grade experience while preserving KDO's backend authority, governed command paths and evidence-first operating model.

## Workspaces covered
- Command Centre and AI Control Plane
- Shared resource workspaces used by AI Fabric, Tool Governance, Connector Fabric, Execution, Reliability Operations, Platform Certification, Security Governance and related resource pages
- Director
- Condition Engine
- Posts
- Business Activation
- Scheduler
- Autonomy
- Knowledge Plane
- GitHub Connector

## Experience improvements
- Shared premium visual language with responsive layouts, restrained cyan accents, refined surfaces, light-theme treatment, keyboard focus visibility and reduced-motion support.
- Functional search and filtering for Director subsystems, Condition Engine evidence, Posts history, Knowledge Plane truth/provenance and GitHub repositories/CI runs.
- Explicit refresh states and partial-source reporting where multiple backend projections are loaded.
- Scheduler next-fire times now use the timezone declared for each brand.
- Autonomy breaker and learned-pattern projections preserve unknown status, counters, confidence and verification timestamps rather than inserting reassuring defaults.
- Business Activation readiness and confidence remain unknown until the backend supplies the required evidence.
- Director diagnostics and Condition Engine decision impact do not infer healthy/success states from absent evidence.
- Posts channel synchronization is no longer represented by a hardcoded count.

## Authority and integration boundaries
- No backend service, database schema, API contract, authentication/authorization rule or deployment configuration was changed.
- Consequential operations remain on existing governed command paths.
- Scheduler creation and GitHub connection/webhook/sync controls remain unavailable where the repository does not expose a complete governed backend command contract and authoritative result-verification path.
- Missing or unidentifiable backend records remain UNKNOWN/unavailable; no mock operational records, synthetic timestamps or healthy-state substitutions are introduced.

## Validation status
- Source-level structural review performed for the scoped stylesheet and modified page/component files.
- GitHub Actions run #658 passed typecheck, build, security-regression and contract suites on the preceding branch head. The final commits in this phase require a fresh CI run.
- Vercel preview checks have reported the account's `build-rate-limit` condition for both KDO deployments.
- Browser-render inspection is pending; no rendered-preview certification is claimed.

## Release gate
Keep the pull request in draft until a complete CI run passes on the final head, the Vercel preview limitation is resolved, and the changed workspaces have been inspected in a rendered browser session.


## Phase 2 — cross-workspace correctness audit
- ResourceShell status/resource labels now use the correct word-boundary formatter, preventing literal escaped-regex behavior in shared labels.
- Governance Operations now records whether policy, risk, decision and approval collections were actually exposed. An explicitly returned empty collection is displayed as zero; an absent collection remains NOT EXPOSED. Evidence-state indicators no longer use a live-looking accent for unavailable states.
- Incident Center's direct Resolve action now re-reads the backend incident record and only updates local status after an explicit resolved/closed/neutralized state is observed. A successful command response alone is not treated as proof of resolution.
- Reviewed Approval Workbench, AI Fabric and System Situation source flows. Existing governed approval commands and independent source evidence boundaries were retained; unimplemented AI Fabric tabs remain visibly disabled rather than presenting nonfunctional controls.

## Phase 2 validation
- Changes are committed to the same feature branch and PR; a fresh final-head CI run is required.
- Vercel status checks still report the deployment quota / build-rate-limit blocker. A Cloudflare preview comment exists for an earlier commit only and is not treated as current-head visual certification.
- No merge or production deployment has been performed.


## Phase 3 — execution and security truth-state audit
- Execution workspace health no longer defaults to HEALTHY when the snapshot is missing, merely observed, or not proven. It remains UNKNOWN unless a degraded state is explicitly reported; no healthy certification is inferred.
- Execution registry rows without a stable backend execution/intent identifier are excluded instead of receiving synthetic `observed-N` identifiers.
- Security & Governance now tracks whether workspace, tenant, identity, credential and alert collections were actually returned. Observed empty inventories render as zero; unavailable or unrecognized sources remain UNKNOWN / NOT EXPOSED. Governance risk and decision counts use recognized source collections rather than unrelated wrapper objects.

## Phase 3 validation
- The Phase 3 changes are committed to the same feature branch; final-head CI is running or queued and must pass before release.
- Vercel deployment quota remains a preview blocker. The PR remains draft pending successful preview and browser inspection.


## Phase 4 — Reliability & Operations truth-state audit
- Reliability posture now recognizes only explicit healthy/normal/nominal/ready/operational states as healthy; unknown or arbitrary posture labels remain UNKNOWN, while degraded and blocked states retain their restrictive presentation.
- Status color matching now uses exact tokens so UNAVAILABLE and UNHEALTHY cannot be misclassified as AVAILABLE or HEALTHY.
- Missing incident counts, reconciliation queues and recovery sources remain UNKNOWN rather than becoming zero. Observed empty collections remain zero.
- Recovery activity counts only explicit pending, queued, running, in-progress, retrying or recovering states; unrecognized statuses are not silently counted as active.
- Reliability source coverage reflects successful, recognized source responses and workspace-scoped reconciliation availability rather than inferring availability from a selected workspace.
- Governance Operations now presents explicitly empty policy and approval registries as observed rather than NOT EXPOSED.

## Phase 4 validation
- GitHub Actions run #691 passed TypeScript checking, production build, security regression and all contract suites on code head `ba5c3cd6eb4c0a46b97fb898c6d464bf2f7f7ae5`.
- Documentation-only update follows that code head and is subject to the final-head CI run.
- Vercel previews remain blocked by the account deployment quota. No browser-render certification, merge or production deployment is claimed.


## Phase 5 — audit, workflow, workspace and ledger hardening
- Audit Logs no longer assigns synthetic `evt-N` identifiers to records missing an event ID. Missing IDs remain `UNKNOWN`; rendering keys use observed row fields only. The page distinguishes an explicitly empty audit collection from an unrecognized/missing collection.
- Workflows now reports LIVE only when a recognized workflow collection is present. An unsupported response shape remains UNKNOWN instead of being described as an empty workflow inventory.
- Workspaces now distinguishes a confirmed empty inventory from an unavailable/unrecognized source. After `workspace.create`, the UI verifies a newly observed workspace record with a new backend ID before reporting creation as verified or attempting session activation; command acceptance alone is not presented as proof.
- Execution Ledger distinguishes a backend-returned empty transaction collection from a missing/unsupported collection, and retains UNKNOWN for the latter.

## Phase 5 validation
- Phase 5 code commits are on the existing feature branch; fresh final-head CI is required.
- Cloudflare preview deploys the last certified branch head. Vercel remains quota-blocked; no merge or production deployment is performed without final preview inspection and all required checks.
