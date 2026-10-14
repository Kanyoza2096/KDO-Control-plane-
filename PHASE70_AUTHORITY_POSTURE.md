# Phase 70 — Authority / Operational Posture Separation

## Principle
The owner owns the organism and does not lose command authority merely because the organism is sick, degraded, stale, or unreachable.

## Canonical model
- **Operator** answers who is acting.
- **Command Authority** answers whether the authenticated principal may issue commands.
- **Operational Posture** describes organism condition.
- **Policy / Guardian** determines whether a particular action is admissible under that condition.
- **Verification / reconciliation** determines whether the requested action actually occurred.

Therefore:

`OWNER + authenticated + workspace authorized => COMMAND AUTHORITY = AUTHORIZED`

Organism health is not an authority prerequisite.

## UI
The authority bar separates `COMMAND AUTHORITY` from `OPERATIONAL POSTURE`. `OBSERVING` is no longer used to represent a healthy owner waiting for organism verification.

## Safety
This change does not bypass Guardian, scopes, role checks, autonomy policy, leases, fencing, or backend verification. It only prevents operational health from being incorrectly interpreted as loss of ownership authority.

## Compatibility
`OBSERVING` and `VERIFIED` remain representable in the legacy browser state union for compatibility with existing truth/evidence components, but they are no longer used to decide whether an authorized owner may issue commands. The command gate is `commandAuthority === AUTHORIZED` / `commandReady === true`.
