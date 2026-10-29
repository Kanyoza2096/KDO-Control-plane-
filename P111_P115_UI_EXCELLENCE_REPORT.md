# KDO v2.66.0 — P111–P115 UI Excellence and Accessibility

## Scope
This batch treats command-center usability as a product-quality requirement alongside truth and authorization. Changes are focused on shared navigation, the status header, and the shared visual system rather than decorative dashboard-only changes.

## Phase results
- **P111 — Navigation discoverability:** automatically expands the active page's section, supports Escape to close the mobile drawer, and adds disclosure semantics for collapsible groups.
- **P112 — Status semantics:** labels WebSocket state as transport status and explicitly states that it does not verify backend health or command readiness. Workspace IDs remain inspectable when visually truncated.
- **P113 — Visual system:** adds a clear navigation-search focus state, improved mobile touch target sizing, light-theme parity, and reduced-motion support.
- **P114 — Accessibility and feedback:** marks the current page for assistive technology, announces empty search results, and reports filtered result counts.
- **P115 — Release gate:** aligns package, lockfile, and app metadata to v2.66.0 and registers the new certification scripts.

## Verification limits
P111–P115 are source/static certifications. They do not replace browser/device visual QA, a dependency-restored production build, or live KCPG/backend verification. The existing missing dependency and live-backend constraints remain open.
