# KDO Design System Specification

Status: implementation specification for the KDO Elite Command Center. It describes the system already used by the mission, Director, organism and shell surfaces. It does not introduce new backend capability.

## 1. Principles

1. **Evidence before decoration.** Every visual state must map to a source, a time or an explicit UNKNOWN/UNAVAILABLE.
2. **One organism.** Navigation, workspace context, mission context, status language and surfaces share one visual grammar.
3. **Calm density.** Dense operational information with clear hierarchy, disciplined spacing and restrained borders. No marketing-scale typography.
4. **Configuration is not readiness.** A configured connection, a registered route or a declared dependency is not a healthy or live capability.
5. **Green is earned.** Green is reserved for verified healthy outcomes. Activity, completion and readiness are not automatically green.
6. **Mobile is first-class.** Critical actions and mission details must remain readable and reachable at 390 CSS pixels.

## 2. Colour and status semantics

Canonical tokens live in `src/styles/kdo-tokens.css`.

| Role | Token | Value | Use |
| --- | --- | --- | --- |
| Midnight base | `--kdo-midnight-950` | `#03060d` | App background |
| Deep surface | `--kdo-midnight-900` | `#050a14` | Shell base |
| Raised surface | `--kdo-navy-800` | `#0a1322` | Panels and cards |
| Cyan | `--kdo-cyan` | `#22d3ee` | Active observation, focus, primary signal |
| Turquoise | `--kdo-turquoise` | `#2dd4bf` | Secondary series and execution signal |
| Green | `--kdo-emerald` | `#34d399` | Verified healthy only |
| Amber | `--kdo-amber` | `#fbbf24` | Caution, pending, stale, configured |
| Rose | `--kdo-rose` | `#fb7185` | Failure, denial, unavailable, error |
| Text | `--kdo-text` | `#e2e8f0` | Primary text |
| Muted text | `--kdo-text-muted` | `#94a3b8` | Secondary text |
| Subtle text | `--kdo-text-subtle` | `#64748b` | Labels and metadata |
| Faint text | `--kdo-text-faint` | `#475569` | Disabled and tertiary metadata |

Status mapping in `src/lib/missionContext.ts`:

- `verified`, `healthy` → emerald.
- `completed`, `complete`, `success`, `succeeded`, `approved`, `active`, `ready`, `ok`, `operational`, `nominal`, `online`, `up`, `done`, `resolved` → cyan. These are activity or outcome states, not proof of health.
- `pending`, `queued`, `executing`, `verifying`, `awaiting`, `in_progress`, `running`, `started`, `processing`, `degraded`, `warning`, `partial`, `stale` → amber.
- `failed`, `error`, `denied`, `blocked`, `critical`, `unhealthy`, `inactive`, `not_completed`, `incomplete`, `cancelled`, `aborted`, `rejected`, `revoked`, `timeout`, `unavailable`, `down`, `offline`, `expired` → rose.
- Empty or unrecognized → restrained grey.

Source observation mapping in `missionSourceTone`:

| State | Tone | Meaning |
| --- | --- | --- |
| `OBSERVED` | Cyan | Records were returned. Not proof of health. |
| `EMPTY` | Neutral | The source responded with zero records. Absence is not success. |
| `LOADING` | Cyan, low emphasis | A read is in progress. Never render as empty or healthy. |
| `STALE` | Amber | Records exist but are outside the freshness budget. |
| `UNKNOWN` | Neutral | The source did not report a recognized state. |
| `UNAVAILABLE` | Rose | The source could not be read. |
| `ERROR` | Rose | The source returned an error. |

## 3. Typography

| Token | Size | Use |
| --- | --- | --- |
| `--kdo-text-micro` | 9px | Mono labels, route IDs, evidence keys |
| `--kdo-text-xs` | 10px | Table metadata, source detail |
| `--kdo-text-sm` | 11px | Secondary body, timeline titles |
| `--kdo-text-body` | 13px | Default operator body |
| `--kdo-text-lg` | 18px | Panel headings |

Families:

- `--kdo-font-sans`: `'Outfit', system-ui, sans-serif` for page and panel headings.
- `--kdo-font-mono`: `'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace` for identifiers, statuses, timestamps, evidence and table data.

Rules:

- Page titles use sentence case, not all caps.
- Labels and statuses use uppercase mono with `0.08em–0.16em` tracking.
- Do not use display typography above 2rem for operational headings.
- Numbers and identifiers always use the mono face.

## 4. Spacing and layout

Spacing scale: `--kdo-space-1` 4px, `-2` 8px, `-3` 12px, `-4` 16px, `-5` 20px, `-6` 24px, `-8` 32px.

Layout rules:

- Page shell: 16–24px horizontal padding on desktop, 12–16px on mobile.
- Panel padding: 12–16px. Dense evidence rows: 8–10px.
- Grid gaps: 6–12px. Avoid uniform 24px gaps that waste operational space.
- Section separation: 12–20px, with a single border or spacing change, not both.
- Maximum content width: 1600px for command surfaces; text blocks 70–80 characters.

Responsive breakpoints:

- `< 640px`: single column; status and metadata wrap; event titles go full-width on a second row; no horizontal scrolling for critical content.
- `640–1023px`: two-column evidence grids where each column remains readable; Director context stacks under the timeline.
- `≥ 1024px`: timeline and Director context can sit side by side (2/3 + 1/3).
- Touch targets: minimum 40px height for primary actions, 36px for secondary controls.

## 5. Surfaces, borders, radii and elevation

| Token | Value | Use |
| --- | --- | --- |
| `--kdo-surface` | `rgba(7, 13, 25, 0.86)` | Standard panel |
| `--kdo-surface-raised` | `rgba(10, 19, 34, 0.92)` | Raised panel or overlay |
| `--kdo-surface-inset` | `rgba(2, 6, 14, 0.55)` | Evidence inset |
| `--kdo-line-subtle` | `rgba(148, 163, 184, 0.10)` | Internal dividers |
| `--kdo-line` | `rgba(148, 163, 184, 0.16)` | Standard border |
| `--kdo-line-strong` | `rgba(148, 163, 184, 0.26)` | Selected or focused border |
| `--kdo-radius-sm` | `0.5rem` | Chips, small controls |
| `--kdo-radius-md` | `0.75rem` | Evidence cards |
| `--kdo-radius-lg` | `1rem` | Panels |
| `--kdo-radius-xl` | `1.25rem` | Hero surfaces |
| `--kdo-elev-1` | subtle 8/24px shadow | Standard panel |
| `--kdo-elev-2` | subtle 18/44px shadow | Raised overlay |

Rules:

- Use one border and one restrained shadow. Do not stack glows.
- Avoid decorative gradients except a single low-opacity ambient wash behind a hero.
- No neon outlines, scanlines or animated grid backgrounds in data-dense regions.
- Selected state uses border plus a low-opacity cyan wash, not a saturated fill.

## 6. Motion

- `--kdo-motion-fast`: 120ms for hover and focus.
- `--kdo-motion-normal`: 180ms for panel transitions.
- Motion must explain a state change: expand/collapse, refresh, loading, selection.
- No looping decorative motion in operational data.
- `@media (prefers-reduced-motion: reduce)` disables transitions and animations for navigation, route truth and mission source cards. Extend this rule to any new animated primitive.

## 7. Iconography

- Use `lucide-react` line icons at 12–20px.
- Icons are functional, not decorative. Pair an unfamiliar icon with a text label.
- Status uses colour plus text; never colour alone.
- Do not use logos or third-party brand marks.

## 8. Core patterns

### Status pill

`src/components/ui/StatusPill.tsx` is the shared status primitive. It uses `statusTone` and exposes the raw status in a `title` attribute.

- Default size: 8px mono, 2px horizontal padding.
- `xs`: graph nodes and dense rows.
- Always render the status text. Do not rely on a coloured dot alone.

### Source evidence card

Use `missionSourceTone(state)` and show:

- Source label and state (`OBSERVED`, `EMPTY`, `LOADING`, `STALE`, `UNAVAILABLE`, `ERROR`, `UNKNOWN`).
- Record count only when known.
- Source path and observed timestamp only when supplied.
- A short detail explaining what the state means.

### Timeline

- Newest first; invalid or unknown timestamps last.
- Each row: time, origin, title, status.
- On mobile, time/origin/status occupy the first row and the title occupies a full-width second row.
- Expanded evidence shows only supplied fields. Missing fields say `NOT RECORDED`, `UNKNOWN` or `UNAVAILABLE`.
- Loading state: counts `…`, footer `event count pending`, explicit loading panel.
- Empty state: only when every authoritative source responded successfully with zero records.
- Partial state: list unavailable, errored, stale, unreported and loading counts separately.

### Table

- Header: mono, uppercase, 8–9px, subtle text, `--kdo-table-header`.
- Rows: 10–11px, `--kdo-table-row` on alternate rows if needed, `--kdo-table-row-hover` on hover.
- Identifiers, timestamps and statuses use mono.
- Numeric columns align right; text columns align left.
- Long identifiers wrap or truncate with a title; never hide the only identifier.
- Empty table: show a state panel, not a blank body.

### Chart

- Series order: cyan, turquoise, amber, slate, light slate (`--kdo-chart-1` … `-5`).
- Grid: `--kdo-chart-grid`; axis: `--kdo-chart-axis`.
- Always show units and a time range.
- Missing samples are gaps, not zero.
- Estimated or forecast series must be labelled; do not merge measured and estimated lines without a legend distinction.
- No decorative 3D, glow or gradient fills.

### Calendar projection

`src/components/scheduler/SchedulerCalendarView.tsx` and `src/lib/schedulerCalendar.ts` implement the read-only schedule calendar.

- Layers stay separate: declared cadence (`CADENCE_PROJECTION`), observed post records (`OBSERVED_POST`) and advisory optimal-time evidence. Never merge advisory evidence into a schedule claim.
- Month is the default; Week and Agenda are peer views. The month grid is a six-week civil grid with `role="grid"`, roving focus, arrow-key movement and `aria-current="date"`.
- Chips: content cyan, news turquoise, observed post slate, published emerald, failed rose, warning amber. Green is only for a verified published record, never for cadence or activity.
- Invalid local times are `INVALID`; DST fall-back is `AMBIGUOUS`; missing timezone is `TZ UNKNOWN`; missing time-of-day is `TIME UNKNOWN`. Unknown and invalid values sort last.
- Recurring content/news conflicts use one banner. Date-specific warnings stay on the affected day and in the day drawer.
- Mobile: 56px day cells, three colour dots plus `+N`, two-column controls, full-width ICS action and a bottom-sheet day drawer. No horizontal overflow.
- The day drawer is a labelled modal with focus trapping, Escape dismissal, focus restoration and body scroll lock.
- Every surface states that no schedule is created or changed. The only export is a provenance-labelled ICS of the current view; events without a valid instant are excluded.

### Command composer

The sequence is explicit:

`UNDERSTAND → PREVIEW → ADMIT → EXECUTE → VERIFY`

- `UNDERSTAND`: deterministic interpretation, labelled as such.
- `PREVIEW`: gates for role, scope, workspace, gateway advertisement, lifecycle/evidence, risk and policy. Preview never dispatches.
- `ADMIT`: explicit operator acknowledgement. Never claim ADMITTED before the governed pipeline returns it.
- `EXECUTE`: only through the existing governed command pipeline.
- `VERIFY`: show transaction/evidence identifiers only when returned.

### Loading, empty, error and unavailable

| State | Visual | Copy rule |
| --- | --- | --- |
| Loading | Cyan pulse or `LOADING` label; counts `…` | Never say empty, ready or healthy |
| Empty | Neutral panel; zero-record explanation | Only after a successful zero-record response |
| Stale | Amber; observed time and freshness budget | Never present stale data as current |
| Unavailable | Rose/neutral; missing contract or failed read | Never fabricate a fallback value |
| Error | Rose; error class and retry action if available | Do not expose secrets or raw stack traces |
| Unknown | Neutral; explicit `UNKNOWN` | Do not infer a positive state |

## 9. Accessibility

- Contrast: primary text `#e2e8f0` on midnight surfaces; muted text `#94a3b8`; avoid text below `#64748b` for essential content.
- Focus: `--kdo-focus-ring` on `:focus-visible`; use `.kdo-focusable`.
- Keyboard: every interactive control must be reachable and operable; expanded evidence uses native `<details>` or an equivalent with `aria-expanded`.
- Screen readers: status text is always present; icons use `aria-hidden="true"` when decorative; loading regions use `role="status"`.
- Reduced motion: honour `prefers-reduced-motion`.
- Touch: 40px minimum primary target, 36px secondary; no hover-only critical action.
- Responsive: no horizontal overflow for critical content at 390px; long identifiers wrap or truncate with a title.

## 10. Implementation map

| Concern | File |
| --- | --- |
| Colour, spacing, type, chart/table/timeline tokens | `src/styles/kdo-tokens.css` |
| Shell, navigation, focus and reduced motion | `src/styles/kdo-shell.css` |
| Status mapping | `src/lib/missionContext.ts` |
| Shared status primitive | `src/components/ui/StatusPill.tsx` |
| Mission timeline | `src/components/mission/MissionTimeline.tsx` |
| Director mission context | `src/components/mission/DirectorMissionContextView.tsx` |
| Organism readiness and coordination | `src/lib/organismReadiness.ts`, `src/pages/OrganismIntelligence/index.tsx` |
| Governed command intake | `src/lib/commandIntake.ts`, `src/pages/CommandIntake/index.tsx` |
| Shell route truth | `src/pages/registry.tsx`, `src/components/Sidebar.tsx` |

## 11. Do and do not

Do:

- Use the semantic tokens instead of page-specific hex values.
- Show source, time and provenance beside operational evidence.
- Use cyan for activity, amber for caution, rose for failure and grey for unknown.
- Keep mission details readable at 390px.
- Label static architecture and advisory intelligence.

Do not:

- Use green for completed, active, configured or merely reachable states.
- Render `0` while a source is loading.
- Fill a missing transcript, topology, cost or health value with a plausible placeholder.
- Add decorative telemetry, fake charts or agent activity.
- Copy reference-product layouts, logos, assets or enterprise features.
