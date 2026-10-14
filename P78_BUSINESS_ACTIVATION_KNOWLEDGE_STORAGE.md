# KDO Command Center P78 — Business Activation Knowledge Storage

## Phase 5
The Business Activation review gate now crosses the durable Knowledge Plane boundary.

### Operator flow
1. Describe the business in natural language.
2. Extract exactly `business_hours` and `refund_policy`.
3. Review and correct individual fact types.
4. Confirm explicitly.
5. Command Center calls the backend confirmation boundary.
6. Backend persists the reviewed facts as confirmed Knowledge Plane state.
7. New versions supersede prior active versions.
8. Replaying the same extraction is idempotent.

### UI authority rule
The browser never writes the fact store directly and never becomes the source of truth. The page only projects the confirmation response from the backend.

### Runtime read rule
The backend current-facts boundary exposes only confirmed, non-superseded facts by default.

### Mobile
The Phase 5 changes remain in the existing normal document-flow Business Activation layout. No new fixed-height or nested mobile scroll owner was introduced.

## Validation
- Changed Business Activation TSX: syntax transpilation PASS.
- Changed apiClient TS: syntax transpilation PASS.
- Backend selected cumulative suite: 25/25 PASS.
- Full dependency-backed frontend typecheck/build remains an external gate because `node_modules` is not included in the cumulative archive.
