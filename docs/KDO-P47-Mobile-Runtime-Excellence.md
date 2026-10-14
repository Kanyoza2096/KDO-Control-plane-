# KDO P47 — Mobile + Runtime Excellence Certification

## Objective

Make the Command Center phone experience use normal document scrolling while preserving desktop workspace behavior and transient overlays.

## Mobile invariants

- The document is the page scroll owner on phone widths.
- The page host is not a mobile `overflow-y:auto` scroll container.
- The application shell has no mobile fixed height/max-height trap.
- The top navigation is normal document flow on phone widths.
- There is no fixed mobile bottom navigation bar.
- Fixed overlays remain permitted only when they are transient UI such as dialogs, command palettes, drawers, or status notices.
- Desktop may retain workspace-specific sticky/fixed behavior.
- Typography remains compact; this pass does not increase the global type scale.

## Runtime invariants

- A successful render must not depend on a nested mobile scroll container.
- Loading, error, empty, stale, and unavailable states remain explicit.
- Page-level hardcoded operational claims are not converted into runtime truth.
- Reduced-motion preferences remain respected.

## Audit scope

The certification scanner covers every TSX page under `src/pages`, all application/layout CSS, and shared shell files.

The scanner is a static safety gate. It does not claim device-level browser testing.
