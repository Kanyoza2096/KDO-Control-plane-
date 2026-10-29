# KDO P26 — Stale-State Safety

## Invariant
Stale evidence is not safe mutation evidence. A consequential operator action must re-observe the relevant authoritative state before execution.

## Resource certification
Resource presence, capability count, or provider count does not imply BOUND/CERTIFIED/ACTIVE. Those states require explicit backend lifecycle evidence.

## UI rule
Unknown or stale state must remain visible as unknown/stale rather than being promoted to healthy, active, certified, or executable.
