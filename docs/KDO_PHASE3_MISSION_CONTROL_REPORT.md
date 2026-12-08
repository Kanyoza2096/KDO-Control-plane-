# KDO Phase 3 — Mission Control Hierarchy

Status: **implemented and verified on `feat/elite-mission-control`.** No merge or deployment performed.

## Outcome

Mission Control now has an explicit three-level hierarchy over one authoritative state:

1. **Primary — mission timeline.** A single chronological feed merges:
   - authoritative situation events (`situation.sources.events`),
   - authoritative execution transactions (`situation.sources.execution`),
   - Director tasks (`api.getDirectorTasks()`).
2. **Secondary — organism graph.** The existing authoritative topology graph remains the system-relationship view. It is not replaced by a decorative diagram.
3. **Tertiary — Director conversation link.** A real Director posture projection with a direct link to the Director surface. The panel does not duplicate or fabricate transcript content.

## Timeline behaviour

- Newest first; records without a parseable timestamp are labelled `TIME UNKNOWN` and sorted last.
- Each row expands to show source path, command/transaction/correlation identifiers and primitive evidence fields.
- `Inspect evidence` opens the existing investigation workspace with the event evidence.
- Counts are separated by origin: situation, execution, Director task.
- Empty feeds render `No mission events reported` and `Absence is not success`. A failed Director task feed is labelled separately.

## Director link behaviour

- Uses the existing `useDirectorSnapshot` projection (health, meta status, decisions, learning contexts, capabilities, diagnostics).
- Shows posture, version, observation time and observed facts.
- If Director evidence is unavailable, the panel says so and still links to the authoritative Director surface.
- No synthetic chat messages, typing indicators, or fabricated mission progress.

## Files

- `src/components/mission/MissionTimeline.tsx`
- `src/components/mission/DirectorMissionLinkView.tsx` — pure presentation
- `src/components/mission/DirectorMissionLink.tsx` — data container
- `src/pages/Dashboard/index.tsx` — hierarchy and evidence handoff
- `scripts/phase162-mission-timeline-certify.mjs`
- `package.json` — `test:p162`

## Verification executed

| Gate | Command | Result |
| --- | --- | --- |
| Mission Control certification | `npm run test:p162` | Passed: ordering, unknown-time last, absence states, Director link, evidence action |
| TypeScript | `npm run typecheck` | Passed |
| Production build | `npx vite build` | Passed (existing chunk-size warnings only) |
| Governed mutation regression | `node scripts/governed-mutation-certify.mjs` | Passed |
| Authority fail-closed regression | `node scripts/phase126-authority-fail-closed-certify.mjs` | Passed |

Visual QA used a temporary same-origin mock gateway with situation events, execution transactions, topology nodes and Director tasks. It confirmed the timeline renders newest-first, Director tasks appear as their own origin, the Director link renders, and the topology graph remains secondary. The mock server was not committed.

## Security and governance preserved

- No new endpoint, credential path or mutation transport.
- Timeline and Director panels are read-only projections.
- Evidence inspection uses the existing investigation workspace.
- No change to approvals, Action Kernel, audit, reconciliation, repository pinning or workspace isolation.

## Known limitations

- Director task payload shapes are normalized defensively; unrecognized fields are not promoted into facts.
- The timeline shows the newest 14 records. It is not a paginated audit ledger; the Audit and Execution routes remain authoritative for complete history.
- The organism graph still depends on the backend topology source. When topology is absent, the graph states that it is unavailable rather than drawing an invented organism.
