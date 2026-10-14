# KDO Mobile Readability Release

## Purpose
The KDO smartphone experience is the primary operator surface. This pass establishes a deliberate mobile typography floor so enterprise telemetry remains readable without requiring zoom.

## Typography principles
- Normal mobile body/control text: 14–15px minimum.
- Operational labels/meta: 10–12px minimum where compactness is justified.
- Primary values: 15–19px or larger.
- Mission titles: ~28–30px on narrow phones.
- Section headings: ~18–19px.
- Form controls: 15px to avoid difficult mobile input behavior.
- Existing 6–10px compact telemetry styles were selectively raised rather than globally inflating icons or decorative elements.

## Key fixes
- Removed the 6px mobile page-label treatment.
- Raised mobile page title to 14px.
- Raised authority, command-authority, Mission Control, operations, evidence and legacy operator telemetry text floors.
- Increased mobile command subtitles and form controls.
- Preserved monospace visual language while improving legibility.
- Preserved the mobile-first scroll architecture and fixed bottom navigation.

## Validation
Static CSS structure and source-level architecture remain intact. Physical-device browser validation and dependency-backed production build remain external certification steps.
