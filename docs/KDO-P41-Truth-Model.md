# P41 Truth Model

The Command Center is a projector of backend authority. It must distinguish:

- `OBSERVED`: authoritative source returned data.
- `UNAVAILABLE`: source could not be observed in this refresh.
- `DEGRADED`: aggregate truth is incomplete or explicitly degraded.
- `UNKNOWN`: insufficient evidence to claim a state.
- `LIVE`: only permitted when the required authoritative source set is available and supports a live posture.

A partial read is never upgraded into a healthy system state.
