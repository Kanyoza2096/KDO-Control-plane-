# Phase 87 — Mobile Sidebar Positioning and Drawer Recovery

## Root cause
The mobile CSS retained a prior P72 rule that forced `.kdo-sidebar` to `position: relative`, `width: 100%`, `height: auto`, and `overflow: visible`. The menu toggle only changed visibility, so the sidebar rendered as a normal full-width block at its DOM location in the content frame rather than as a viewport-anchored navigation drawer. Later mobile rules reinforced document-flow behavior.

## Change
- Added a dismissible viewport backdrop when the mobile menu is open.
- Anchored the mobile sidebar to the viewport's top/left/bottom edges with a bounded phone width and explicit stacking order.
- Kept scrolling inside the navigation list while the brand/header and system dock remain in the drawer layout.
- Kept desktop sidebar behavior unchanged at 768px and wider.
- Left backend authority, command dispatch, and health truth semantics unchanged.

## Validation limits
The P87 script checks source and CSS contracts. It does not replace a real browser/device visual test. Production build/typecheck remain uncertified until local dependencies are restored and the actual release commands run successfully.
