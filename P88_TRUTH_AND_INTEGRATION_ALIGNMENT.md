# Phase 88 — Truth & Integration Alignment

Release: KDO 2.60.0

## Scope

This phase upgrades two existing surfaces rather than inventing new pages: Connector Fabric and System Situation.

### Connector Fabric

- Separates connector inventory from integration-health observations.
- Normalizes connector identity before matching inventory rows to health records.
- Counts healthy, unhealthy, degraded, and unknown states against inventory items with matched evidence.
- Exposes health records that do not map to known inventory entries.
- Removes the unsupported positive-trend delta from the healthy KPI.
- Preserves unknown when no recognized health signal exists; does not synthesize health.

### System Situation

- Reads the canonical command-center read model, topology, and deep-health sources independently.
- Uses settled request outcomes so one unavailable source does not erase the others.
- Separates source response status from the backend's health claim.
- Shows source timestamps when supplied by the backend.
- Counts topology nodes/relationships only when recognized arrays exist in the received payload.
- Explicitly reports an unrecognized topology payload shape rather than fabricating a graph or count.

## Verification

Run `node scripts/phase88-truth-integration-certify.mjs` and the existing P82–P87 checks. These checks validate source contracts and release metadata; they do not replace a production build, browser test, or live backend verification.

## Known limitations

- Actual payload shapes and freshness semantics must be confirmed against a reachable KCPG backend.
- `RECEIVED` means the endpoint returned a payload; it does not mean the service is healthy or that the payload is fresh.
- If backend topology uses a different node/edge schema, the page will identify the shape as unrecognized until a documented contract mapping is added.
- Production build and browser/device verification remain separate required gates.
