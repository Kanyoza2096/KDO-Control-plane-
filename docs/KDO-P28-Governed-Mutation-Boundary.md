# KDO P28 — Governed Mutation Boundary

## Objective

Ensure every consequential Command Center mutation enters the shared governed-command safety pipeline before reaching KCPG.

## Invariant

`UI -> runGovernedCommand -> local safety gates -> live KCPG command contract -> KCPG authority -> Action Kernel / governed backend path`

The browser remains a safety/projector layer. It cannot grant authority and it cannot substitute for server authorization.

## P28 finding

Failure & Recovery Lab exposed three KCPG-backed mutations through direct `apiClient` helpers. Although those helpers already used the KCPG transport, they bypassed the Command Center's shared client-side role/scope/workspace/Guardian/autonomy/lifecycle/evidence checks.

## P28 correction

The three resilience operations now use governed command definitions:

- `failure.scenario.execute`
- `failure.run.recover`
- `failure.run.verify`

The live KCPG registry remains authoritative. If the gateway does not advertise one of these commands, dispatch is blocked.

Until the gateway contract generator publishes these commands canonically, the definitions are maintained as a small supplemental client allowlist with conservative roles/scopes. This is deliberately temporary and does not create execution authority.

## Verification

- Direct Failure & Recovery mutation calls removed from the page.
- Shared governed-command path used for execute/recover/verify.
- Existing KCPG transport remains the actual backend dispatch path.
- Archive integrity verified.
