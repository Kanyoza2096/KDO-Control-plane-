# Phase 57 — Business Activation and Brand Operations

## Scope

This increment hardens the existing Business Activation and Brands pages rather than adding duplicate routes.

## Changes

- Brand query cache keys now include the selected workspace ID, preventing cached brand lists from being reused across workspace selections.
- Brand creation invalidates only the corresponding workspace-scoped brand query.
- Business Activation now exposes an explicit manual readiness refresh action.
- The readiness panel no longer presents an absent readiness payload as proof that there are no blockers. It shows an unknown state until a backend readiness response exists.
- Activation remains gated on the backend-provided `activation_ready` field and is dispatched through the governed command path.
- Brand reads and mutations continue to use existing backend APIs and governed commands. No fixture data was added.

## Certification

From `ui/`, run:

```sh
node scripts/phase57-business-activation-brand-certify.mjs
```

This is source-level certification only. It does not prove live API availability, tenant authorization behavior in a deployed environment, or browser end-to-end behavior.

## Known limitations

- No live backend or browser session was available for this delivery verification.
- The frontend production build is not certified in this environment because project dependencies (including Vite) are not installed here.
- The current readiness adapter derives a narrow activation status from the Knowledge Plane response; full multi-check readiness requires the backend to provide its authoritative check list and blockers. The UI must not imply broader coverage than that payload supports.
