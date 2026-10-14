# P59 — Evidence-Aware Knowledge Plane

## Objective
Promote Knowledge Base from a thin document/index page into a provenance- and evidence-aware operator projection without creating a second source of truth or execution authority.

## Contract
`kdo.knowledge/v1`

## Resource model
Each knowledge record may expose:
- identity/title/content type
- data class: DOCUMENT, OPERATIONAL_EVIDENCE, AUTHORITATIVE_STATE, DERIVED, UNKNOWN
- truth: OBSERVED, DEGRADED, UNKNOWN, CONFLICTED, STALE, UNPROVEN
- workspace scope
- version/supersession
- source identity and source kind
- authoritative authority marker
- observation time
- evidence references/fingerprint
- provenance references
- conflict references

## Boundary rules
1. Indexed content is not automatically operational truth.
2. Missing provenance remains UNKNOWN.
3. Evidence references support traceability but do not independently prove final state.
4. Stale/conflicted knowledge cannot be presented as current truth.
5. Knowledge writes continue through the existing governed command path.
6. The Knowledge Plane is projection/read-model logic; it is not an executor or authorization authority.
7. Workspace scope must agree with the authoritative session.
8. Versioning preserves provenance instead of silently overwriting history.

## Operator experience
The Knowledge Plane now exposes:
- truth posture
- evidence-linked count
- conflict count
- provenance/source
- observation time
- version/supersession
- explicit `PROVEN` vs `NO` classification
- honest UNKNOWN/empty/error states

## Evidence rule
A record is treated as proven by the frontend classifier only when it is explicitly OBSERVED, has a non-UNKNOWN authority, has an observation time, and exposes an evidence reference or fingerprint. This is a UI safety classifier, not a replacement for backend verification authority.

## Validation limitation
This pass does not claim live backend truth, production PostgreSQL/Supabase evidence, or a full TypeScript build when dependency installation is unavailable. Those require the deployed environment and authoritative backend evidence.
