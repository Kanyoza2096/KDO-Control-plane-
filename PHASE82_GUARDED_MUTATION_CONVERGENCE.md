# Phase 82 — Guarded Mutation Convergence

## Scope
This phase continues the Command Center/backend alignment by removing direct browser mutations from the Guardian, Reflexes, Autonomous Loop, and Posts surfaces.

## Governed command identities added
- `guardian.scan`
- `guardian.security_scan`
- `guardian.lockdown`
- `guardian.blocklist.add`
- `guardian.blocklist.remove`
- `autonomy.mode.set`
- `autonomy.circuit_breaker.reset`
- `posts.create_draft`
- `posts.delete`
- `posts.retry`

## Execution model
Browser -> KCPG command registry -> authority/role/scope/workspace checks -> durable KCPG transaction -> backend mutation endpoint.

Posts delete/retry/create are now dispatched through KCPG rather than calling the backend mutation API directly from React. Guardian scans, lockdown, blocklist mutations, autonomy mode, and circuit-breaker reset follow the same KCPG front door.

This phase intentionally does not claim that every backend mutation has already been converted to the Action Kernel. The KCPG command front door is now the browser-side authority boundary; Action Kernel convergence remains the next backend hardening step for mutation classes that can be represented as durable action intents.

## Frontend changes
- `Guardian/ThreatGauge.tsx`: `guardian.scan`
- `Guardian/GuardianHeader.tsx`: `guardian.security_scan`, `guardian.lockdown`
- `Guardian/IPBlocklistMatrix.tsx`: blocklist add/remove commands
- `Reflexes/index.tsx`: `autonomy.mode.set`
- `AutonomousLoop/index.tsx`: `autonomy.circuit_breaker.reset`
- `AutonomousLoop/AutonomousHeader.tsx`: `autonomy.mode.set`
- `Posts/index.tsx`: `posts.create_draft`
- `Posts/PostList.tsx`: existing governed `posts.delete` / `posts.retry` now have live gateway contracts
- alignment metadata marks these pages backend-bound

## Gateway changes
`src/contracts/commands.js` now advertises the command identities above. Path parameters are resolved safely in `commandPolicy.js` for backend routes such as `/posts/{post_id}`, `/guardian/blocklist/{ip}`, and `/autonomy/circuit-breakers/{breaker_id}/reset`.

## Validation
- Backend regression suite: **338 passed, 1 warning**.
- Gateway JavaScript syntax checks: **passed** for changed contract/policy files.
- Gateway command registry smoke check: **10 new command identities present**.
- Frontend full TypeScript compile: **not release-gated** because the workspace has no installed React/Vite dependency tree; the environment also exposes pre-existing type errors. Changes were statically inspected.

## Honest status
This phase closes a meaningful browser-to-backend contract gap. It does not certify external provider E2E, Supabase/RLS, Redis lease recovery, or production frontend compilation. Those remain deployment/staging validation items.
