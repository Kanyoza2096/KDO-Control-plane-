# Phase 93 — Frontend Build Certification Gate

## Objective

Certify the React/TypeScript control plane only when its locked Node dependencies are actually installed and both TypeScript and the production Vite/server build execute successfully.

## Gate

`scripts/frontend-build-certify.mjs` checks for the local Vite, TypeScript, and esbuild executables before invoking:

1. `npm run typecheck`
2. `npm run build`

A missing dependency is a **BLOCKED** certification state, not a pass and not a source-code failure.

## Current result

**BLOCKED by environment/dependency availability.**

The checkout contains the package manifest and lockfile, but the local `node_modules` package directories are incomplete/empty. `npm ci --offline` cannot restore them because the required tarballs are not present in the local npm cache, and external registry DNS/network access is unavailable in this runtime.

Independent source-level checks still pass:

- 361 TS/TSX source files parsed with TypeScript with no parser diagnostics.
- 31 JS/MJS scripts pass Node syntax checking.
- 392 source/scripts files have no missing relative imports.
- Auth certification: PASS.
- Route-contract certification: PASS.
- Runtime-contract certification: PASS.
- Authority-posture certification: PASS.
- Capability certification: PASS.
- Transaction reconciliation certification: PASS.
- Event reconciliation certification: PASS.
- Governed-mutation certification: PASS.

Phase 67 route drift remains **0 failures / 7 parameter-name warnings**; those warnings are manifest placeholder-name differences rather than unmatched route shapes.

## Certification policy

Do not label the frontend production-build gate certified until the locked dependencies are installed and both `typecheck` and `build` return zero.
