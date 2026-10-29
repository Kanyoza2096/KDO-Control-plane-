# KDO Command Center P19 — Operational State Ownership

## Scope
P19 hardens the Command Center boundary between backend-observed security state and browser-local presentation state.

## Changes
- Guardian Zero-Trust controls no longer initialize policy toggles to `true`.
- Guardian Zero-Trust controls no longer claim `POLICIES ACTIVE` without backend evidence.
- Key rotation no longer starts a fabricated five-minute local countdown.
- Key rotation is requested through the existing governed `guardian.lockdown` command and the UI refreshes from backend evidence afterward.
- Guardian threat posture no longer derives from the global store's `0` default; the header observes Guardian backend status and shows `DEFENSE UNKNOWN` when unavailable.

## Invariants
1. Missing security evidence is `UNKNOWN`, never healthy or active.
2. Browser-local state cannot represent successful production security mutation.
3. Consequential security actions remain behind the existing governed command path.
4. No new execution or authorization authority is introduced.

## Validation
- Static source checks: PASS
- Archive integrity: PASS
- Full TypeScript build: not claimed when dependencies are absent.
