# KDO Control Plane — Phase 5 Notes

Date: 2026-10-14

## Purpose
Make analytics and tool-governance workspaces meaningfully interactive while preserving backend authority boundaries and the rule that unknown data remains unknown.

## Changes

### Analytics (`src/pages/Analytics/index.tsx`)
- Performance range selection now keys the query by range and passes an allow-listed `range` query parameter to the API client.
- Added explicit refresh with pending-state feedback.
- Added client-side search over observed backend records, visible matching/total counts, and clear-search control.
- Added CSV export of the currently filtered observed rows. The export does not fabricate values; absent cells remain blank.
- Added a distinct no-match state when a search yields no rows.

### API client (`src/lib/apiClient.ts`)
- `getAnalyticsPerformance(range?)` accepts only `7d`, `30d`, `90d`, or `1y` and includes the selected range in the request query string.
- No write/command endpoints were added.

### Tool Governance (`src/pages/ToolGovernance/index.tsx`)
- Resource tabs are now controlled and actually switch the page content.
- Invocation lifecycle dispositions can be searched and selected to inspect their meaning.
- Safety invariants are shown in their own tab.
- The selected disposition is explicitly described as a reference state, not live authorization evidence.
- Tool inventory and trust posture remain `UNKNOWN` when authoritative evidence is unavailable.

## Validation and limits
- Source-level checks and the existing structural certification scripts are run as part of this phase packaging.
- Dependency installation is unavailable in this environment, so full TypeScript compilation, Vite production build, and live browser/backend behavior remain unverified.
- The analytics range parameter is sent to the existing backend route. Whether the deployed backend honors it must be confirmed in integration testing; no synthetic historical series is generated in the UI.
