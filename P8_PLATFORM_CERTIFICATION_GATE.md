# KDO Command Center — P8 Platform Certification Gate

## Purpose
Create one mission-level operator surface for platform readiness and certification evidence without creating a second authority.

## Invariants
- The browser never grants certification.
- The browser never admits customer exposure.
- Production autonomy remains `NOT_PROVEN` until authoritative live evidence exists.
- Missing evidence remains `UNKNOWN`.
- Existing execution, governance, connector, security, sector and reliability planes remain authoritative sources.
- No second executor, ledger, authorization authority, or lifecycle store is introduced.

## Static checks
- Platform Certification page exists.
- Registry exposes exactly one Platform Certification entry.
- Existing Final Platform Certification remains available.
- Existing domain planes remain available.
- No browser-side mutation authority is introduced.
- P0 mobile rules remain intact.

## Release status
P8 is a control-plane convergence release. It does not claim live production certification.
