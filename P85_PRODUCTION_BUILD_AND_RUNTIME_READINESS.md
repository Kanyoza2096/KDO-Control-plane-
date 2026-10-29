# Phase 85 — Production Build and Runtime Readiness

Release: **2.57.0**

## Objective

Make release readiness evidence honest and reproducible. Static contract certification, dependency-backed compilation, production bundling, performance budgets, mobile/browser behavior and live backend verification are distinct evidence classes; one must never be represented as another.

## Implemented

- Aligned `package.json`, the root package-lock entry, and `metadata.json` to release `2.57.0`.
- Added `test:p85` to validate version alignment, required build/typecheck/performance gates, required source/configuration files, and release-gate wiring.
- Added explicit dependency preflight for local `vite`, `tsc`, and `esbuild` executables.
- When dependencies are absent, the gate reports build readiness as `BLOCKED` and does not claim a build passed. When present, it runs typecheck and production build separately.
- Wired Phase 85 into release certification and removed the duplicated Phase 84 gate entry.

## Run

```sh
npm run test:p85
npm run typecheck
npm run build
npm run perf:budget
npm run release:certify
```

Run these in a dependency-resolved CI or development environment. Live KCPG and physical-device tests remain separate release requirements.

## Certification boundary

A passing P85 static check is not a passing production build. A passing production build does not prove runtime correctness or live KCPG command execution. Those claims require their own evidence from the target environment.
