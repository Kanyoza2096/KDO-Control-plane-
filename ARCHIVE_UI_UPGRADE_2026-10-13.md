# KDO Control Plane — Archive UI Upgrade

## Source of truth

This pass modifies the supplied `KDO-Control-plane--KDO (3).zip` archive, extracted as `KDO-Control-plane--KDO/`. It does not copy or apply changes from a connected GitHub branch. No merge, deployment, database write, migration, or external action was performed.

## Implemented

- **Command safety:** an unknown command ID no longer silently falls back to the first registered command. The console presents an explicit unsupported state and blocks dispatch.
- **Truthful command outcomes:** the console labels success only when the lifecycle is `completed` and verification is `verified`. Pending/uncertain outcomes use warning language, and session activity is not colored as success for an unresolved outcome.
- **Searchable Mission Center:** operators can filter the command catalog by ID or description.
- **Catalog provenance:** live Gateway-advertised commands are distinguished from local policy definitions. Local definitions are not represented as Gateway registrations.
- **Stale projection handling:** a failed Mission Center refresh clears prior command/job projections rather than leaving old data looking current.
- **Evidence labels:** browser-local session activity is labelled as session activity rather than backend event evidence.
- **Observed subsystem constellation:** nodes and status labels now derive from the backend service-health inventory. Missing inventory is explicitly `UNKNOWN`; Director/Guardian/Council/DFMO are no longer asserted healthy merely because a general live-feed flag is true.
- **Telemetry scope honesty:** removed the visual time-range selector because the current observability queries do not implement range-specific retrieval. The surface now says `CURRENT SNAPSHOT`.
- **Regression certification:** extended `scripts/mission-center-certify.mjs` with archive UI safety and truthfulness checks.

## Verification performed

- Archive UI regression certification: **11/11 checks passed**.
- Existing KCPG domain certification: **PASS**.
- Existing generated command registry contract certification: **PASS** (3 checks).
- P73 unified operator certification: **PASS**.
- P74 operational command surface certification: **PASS** (8/8).
- P75 release-gate structural certification: **PASS** (10/10 structural domains; not a runtime build).
- TypeScript `transpileModule` syntax checks for the four modified TSX files: **0 syntax/transpile diagnostics**.

## Existing blockers observed

- `scripts/auth-certify.mjs` fails because it expects the retired `/auth/control-login` route.
- `scripts/kcpg-contract-smoke.mjs` and `scripts/kcpg-contract-certify.mjs` fail on the same stale `/auth/control-login` expectation.
- `node_modules` is absent from the supplied archive, so a full dependency-backed TypeScript check and production build were not run. Syntax transpilation is not a substitute for those checks.
- No live Gateway/browser end-to-end verification was run.

## Release posture

This is a local archive upgrade, not a production-ready certification. Review the resulting diff, install dependencies from the archive lockfile, resolve stale certification contracts, then run the full typecheck/build and integrated staging workflow before release.
