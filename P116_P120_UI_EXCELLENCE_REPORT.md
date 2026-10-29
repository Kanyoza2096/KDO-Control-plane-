# KDO v2.67.0 — P116–P120 UI Excellence and Operational Clarity

## P116 — Command-center evidence hierarchy
Reviewed the Mission Control dashboard's source/status and topology surfaces. Certification checks preserve explicit UNKNOWN and missing-topology states and ensure the metric history is described as observed data. No synthetic telemetry was added.

## P117 — Draft creation semantics
Updated the Posts composer to say “Compose Draft Post” and “Create Draft Post”. It no longer claims to schedule a broadcast when the handler submits `posts.create_draft`. Added required content semantics, a content length ceiling, and more visible keyboard focus states. Publishing remains separately governed.

## P118 — Brand registry metrics
Renamed the Active metric to Explicitly active and restricted the count to explicit `active`/`enabled` states. Workspace is now shown as BOUND or UNKNOWN rather than implying that a workspace selection means backend health. Added an accessible name and visible focus state to brand filtering.

## P119 — Knowledge Base accessibility
Added explicit accessible names to search and document fields, required semantics for content, larger input targets and visible keyboard focus. Existing evidence/provenance and no-synthetic-record behavior is preserved.

## P120 — Release registration
Bumped package, lockfile and app metadata to 2.67.0. Registered P116–P120 checks and included them in release certification.

## Verification limits
P116–P120 scripts are source/static checks. They do not prove browser rendering, cross-device layout, a successful production build, or live KCPG/backend command execution. Dependency restore/build remains blocked by the previously observed missing dependencies and registry access failure; live backend remains unconfigured. These are not certified as production-ready based on static checks alone.
