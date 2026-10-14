# KDO Command Surface Audit

- Registry page ids: **73**
- Page directories: **74** (includes non-page/shared directories)
- Direct page-level mutation transports: **0**
- Capability registry entries: **20**

## Enforcement

- Operator mutations are represented by named API client methods.
- Pages are prohibited from using `api.request()` directly for POST/PUT/PATCH/DELETE operations.
- Authoritative mutation metadata lives in `src/contracts/capabilities.ts`.
- The page registry remains the canonical navigation source.
- Local UI actions may exist only when they do not claim backend state changed.

## Remaining integration work

- Map every mutation button to a capability id in the UI layer.
- Add runtime command-transaction reconciliation for long-running mutations.
- Replace unsupported mutation placeholders with real KCPG commands as backend contracts are exposed.
- Run browser + live KCPG integration tests in staging.
