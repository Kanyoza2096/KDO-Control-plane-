# Phase 89 — Backend Contract & Runtime Verification

Release version: **2.61.0**

## What this phase establishes

- Adds a repeatable contract certification for the three System Situation reads: `/command-center/read-model`, `/topology`, and `/health/deep`.
- Verifies that the KDO client attaches correlation and control-plane identity, propagates workspace context where applicable, treats non-2xx as errors, and does not fabricate a payload for HTTP 204.
- Verifies the Situation page queries its sources independently and labels successful receipt as source receipt—not proof of health or readiness.
- Wires Phase 89 into the release certification gate.
- Adds optional read-only probes for a configured live KCPG gateway. No command or mutation endpoint is called.

## Evidence and limitations

The KDO project tree contains frontend API client mappings and contract checks, but does not include the KCPG gateway backend route-registration source. Consequently this phase cannot prove that the deployed gateway registers these routes or that the returned business schemas match the UI's expectations without a live endpoint or the backend repository.

Run static certification:

```bash
npm run test:p89
```

For a trusted environment with a reachable gateway, set `KDO_LIVE_KCPG_BASE` to the gateway's REST API base path (the same prefix used by the KDO client) and optionally set `KDO_LIVE_KCPG_COOKIE` and `KDO_LIVE_KCPG_WORKSPACE`. Then run the same command. The probe is read-only and reports HTTP status/content shape; 401/403 indicate an authentication/authorization boundary, not successful schema verification. A 404/405 indicates a likely route or base-prefix mismatch.

## Not certified by this phase

- Production build or TypeScript typecheck (requires installed dependencies/toolchain).
- Live backend route registration when no live base is configured.
- Full payload-schema semantics, real service health, topology completeness, browser/device rendering, or command execution.

Do not interpret a passing static certification as a production readiness claim.
