# 2.25.0 Hardening Evidence

- Contract smoke tests: PASS.
- TypeScript/TSX parser pass: 570 files, 0 syntax errors.
- Package manifest/lock root version: 2.25.0 / 2.25.0.
- Canonical package manager: npm; Bun lockfile removed.
- Browser privileged-token persistence: removed.
- Browser bearer injection: removed; gateway session cookie used.
- Production random telemetry: removed from `src/`.
- Node gateway REST boundary: implemented.
- Node gateway WebSocket boundary: implemented.
- Correlation/workspace propagation: implemented.
- Scope-based dangerous-command gate: implemented.
- Experimental telemetry-heavy pages: excluded from production navigation.

The execution environment did not provide a complete installable dependency tree; `npm ci` could not finish before the tool timeout. Therefore a local Vite production build could not be executed here. The release repository includes CI that runs `npm ci`, typecheck, build, and contract tests on every push/PR. Do not bypass that gate for production deployment.

Thin-module upgrade applied: 2026-09-30. See THIN_MODULES_UPGRADE_REPORT.md.
