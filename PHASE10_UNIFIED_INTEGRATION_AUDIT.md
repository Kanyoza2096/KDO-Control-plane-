# Phase 10 — Unified Cross-Layer Integration Audit

Generated: 2026-10-14T20:44:57.111Z

> **Status: STATIC CROSS-LAYER AUDIT.** This report compares checked-in route and command manifests. It does not perform live HTTP calls, run business mutations, certify customer parity, or certify production readiness.

## Source inventory

- Command Center pages parsed: 99
- Frontend route manifest entries: 159
- Frontend routes with exact Python manifest match: 138
- Frontend routes without exact Python manifest match: 21
- Unique explicit API endpoint literals: 120
- Gateway route manifest entries: 380
- Python route manifest entries: 384
- Governed command registry entries: 59
- Command risk distribution: medium=22, high=32, low=5

## Gateway ↔ Python route manifest alignment

- Unique gateway routes: 379
- Unique Python routes: 384
- Exact matched routes after normalizing the /api/v1 prefix: 377
- Gateway-only routes: 2
- Python-only routes: 7

### Gateway-only routes

- `DELETE /posts/{post_id}`
- `POST /rules/events/simulate`

### Python-only routes

- `GET /sector-packs`
- `GET /sector-packs/{pack_id}`
- `GET /website-integrations`
- `GET /website-integrations/{integration_id}`
- `POST /ai/interpret`
- `POST /website-integrations`
- `POST /website-integrations/{integration_id}/events`

## Frontend routes without an exact Python manifest match

- `POST /auth/control-login` — review for alias, dynamic mounting, legacy route, or genuine contract gap.
- `DELETE /auth/session` — review for alias, dynamic mounting, legacy route, or genuine contract gap.
- `GET /auth/session` — review for alias, dynamic mounting, legacy route, or genuine contract gap.
- `GET /command-center/diagnostics` — review for alias, dynamic mounting, legacy route, or genuine contract gap.
- `GET /command-center/investigations/correlation/{correlationId}` — review for alias, dynamic mounting, legacy route, or genuine contract gap.
- `GET /command-center/situation` — review for alias, dynamic mounting, legacy route, or genuine contract gap.
- `GET /commands` — review for alias, dynamic mounting, legacy route, or genuine contract gap.
- `POST /commands/{command_id}` — review for alias, dynamic mounting, legacy route, or genuine contract gap.
- `GET /commands/{command_id}/transactions/{transaction_id}{query}` — review for alias, dynamic mounting, legacy route, or genuine contract gap.
- `POST /commands/{command_id}/transactions/{transaction_id}/approve` — review for alias, dynamic mounting, legacy route, or genuine contract gap.
- `GET /commands/{command_id}/transactions/{transaction_id}/evidence` — review for alias, dynamic mounting, legacy route, or genuine contract gap.
- `GET /commands/transactions/recent` — review for alias, dynamic mounting, legacy route, or genuine contract gap.
- `GET /control-plane/gateway/observability` — review for alias, dynamic mounting, legacy route, or genuine contract gap.
- `GET /control-plane/gateway/slo` — review for alias, dynamic mounting, legacy route, or genuine contract gap.
- `GET /director/approvals` — review for alias, dynamic mounting, legacy route, or genuine contract gap.
- `GET /director/briefing` — review for alias, dynamic mounting, legacy route, or genuine contract gap.
- `GET /director/status` — review for alias, dynamic mounting, legacy route, or genuine contract gap.
- `GET /director/tasks` — review for alias, dynamic mounting, legacy route, or genuine contract gap.
- `POST /keys` — review for alias, dynamic mounting, legacy route, or genuine contract gap.
- `DELETE /posts/{post_id}` — review for alias, dynamic mounting, legacy route, or genuine contract gap.
- `GET /proxy/api/web/providers` — review for alias, dynamic mounting, legacy route, or genuine contract gap.

## Safety and authority checks

- Gateway workspace validation source evidence: PRESENT
- Gateway mutation policy source evidence: PRESENT
- Python router mount source evidence: PRESENT
- Live operations executed: NO
- Customer parity certified: NO
- Production readiness certified: NO

## Next implementation priorities

1. Review route differences in this report and decide which routes are intentional, aliases, legacy paths, or contract defects.
2. Run gateway and Python contract tests with dependencies installed, then add safe staging smoke tests using a non-production workspace.
3. Trace each high-value Command Center page to its frontend callsite, gateway policy, Python handler, and verification behavior.
4. Keep customer-facing exposure as a separate lifecycle decision; owner access does not automatically mean customer access.
5. Add the customer application route/feature manifest later to complete true workflow parity comparison.

