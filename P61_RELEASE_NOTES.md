# KDO Command Center vNext — P61

## Canonical Platform / Command Center Boundary

P61 makes the ownership boundary explicit: KDO is the whole platform; Command Center is the operator/control-plane surface over it.

### Included
- `kdo.platform-boundary/v1` contract
- P1–P10 phase ownership matrix
- Platform vs Command Center responsibility model
- Backend-evidence certification boundary
- UNKNOWN/UNPROVEN rule when authoritative platform evidence is absent
- Command Center Platform Boundary operator page
- P61 certification script

### Authority rule
Command Center remains projection/operator surface. It does not create a second execution authority, authorization authority, provider gateway, durable ledger, or backend runtime.

### Validation
- P61: 16/16 PASS
- Python syntax: PASS (27 files)
- Full TypeScript build: not claimed; dependencies are not installed in this archive
- Backend/KCPG source: not modified by this pass
