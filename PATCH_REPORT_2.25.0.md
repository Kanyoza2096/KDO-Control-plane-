# KDO Command Center 2.25.0 — Reconciliation/Command Convergence Patch

## Objective
Eliminate the split command architecture identified in the forensic audit and make the Command Center fail-closed around authoritative KCPG command execution and reconciliation.

## Changes applied

1. **Unified state-changing UI mutations**
   - Removed direct mutation calls from `src/store/useStore.ts`.
   - Converted workflow, council, Guardian, Director, Universal Switch, model optimization, credential rotation/revocation, and post delete/retry actions to governed KCPG commands.
   - Authentication login/logout remain transport operations rather than organism mutations.

2. **Live KCPG command registration gate**
   - The browser registry is now a UX allowlist only.
   - `runControlCommand()` first checks `GET /commands` and refuses to dispatch a command that KCPG has not advertised.
   - This prevents the frontend from inventing command support.

3. **Stable operator-intent idempotency**
   - `executeControlCommand()` accepts an explicit idempotency key.
   - A command intent generates one stable key and transport retries reuse it.
   - This prevents a network retry from becoming a second logical command.

4. **Strict reconciliation identity**
   - Workspace, transaction, and correlation identity matching is now fail-closed.
   - If an expected identity is present, the authoritative event/transaction must contain the same identity.

5. **Command readiness vs authority**
   - Operator authorization remains independent of organism health.
   - Dispatch readiness additionally requires a healthy KCPG REST transport.
   - This distinguishes `AUTHORIZED` from `COMMAND READY`.

6. **No optimistic backend state claims**
   - Legacy store mutation methods no longer write returned resource state locally after a mutation.
   - Authoritative event/reconciliation is responsible for state convergence.

7. **Credential architecture cleanup**
   - Browser Supabase client is reduced to an explicit fail-closed stub; direct browser Supabase access is not a supported Command Center path.
   - Existing legacy token cleanup remains only for migration hygiene; no master token is stored by the Command Center.

8. **Release-version convergence**
   - Runtime/package release identity converged to `2.25.0`.
   - Historical phase documents retain their historical phase versions.
   - Release certification checks now validate the cumulative release version rather than incorrectly requiring old phase-specific versions.

9. **New certification gate**
   - Added `test:governed-mutations`.
   - Release certification now includes the governed-mutation gate.

## Verification performed

PASS:
- KCPG contract smoke
- Capability certification
- Event reconciliation certification: 10/10
- Transaction reconciliation certification: 12/12
- Phase 75 certification
- Phase 76 certification
- Phase 78 certification
- Phase 79 certification
- Governed mutation certification: 5/5
- No direct page mutation transport remains outside authentication login/logout.
- No direct mutation transport remains in the Zustand system-state store.

## Remaining certification limitation

A clean dependency tree could not be installed in this execution environment because `npm ci --ignore-scripts` timed out. Consequently `npm run typecheck`, `npm run build`, and the performance budget cannot be honestly certified from this run. Their reported failures are dominated by missing installed dependencies rather than a demonstrated runtime failure in the patched code.

The patch therefore should be treated as **source/contract hardened but not dependency-resolved production certified** until CI or a network-enabled build environment runs the full release gates.

## KCPG backend requirement

The new frontend intentionally fail-closes if KCPG does not advertise the new command IDs. The required registry is documented in `KCPG_COMMAND_REGISTRY_REQUIRED.md`. KCPG must implement/advertise those commands before the corresponding UI action becomes executable.
