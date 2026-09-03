# KDO Phase 44 — Frontend Resilience & Degraded Mode

## Scope
Frontend only. No gateway/backend modifications.

## Implemented
- Explicit connectivity states: online, degraded, offline, reconnecting, unknown.
- Explicit authoritative-data freshness state.
- Browser online/offline observers.
- Realtime connectivity state exposed through a dedicated store.
- Five-second freshness reevaluation against a 30-second default budget.
- Operator-visible degraded/offline/stale banners.
- Explicit messaging that stale data is not live data.
- Reconnect attempt visibility without claiming successful recovery.
- Frontend metrics for connectivity transitions.
- No automatic optimistic mutation on reconnect.

## Safety invariant
Transport connectivity and data freshness are separate dimensions. A connected browser is not automatically considered authoritative if no fresh authoritative record has been observed.

## Failure behavior
- Offline: visible offline state; mutating actions should remain closed.
- Reconnecting: state is explicitly transitional; acknowledgement is not verification.
- Degraded: transport unavailable while browser may still be online.
- Stale: UI warns even if transport appears connected.
- Unknown: absence of evidence remains unknown.

## Performance
Connectivity event handlers are O(1). Freshness checks are O(1). The periodic timer is a single bounded callback and is cleaned up on unmount.

## Production gate
Source-complete, but release certification still requires dependency-resolved typecheck/build, integration tests, browser profiling, and realtime fault-injection testing.
