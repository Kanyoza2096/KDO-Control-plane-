# KDO Command Center — Mobile-First Elite Release Report

## Scope
This release addresses the smartphone-first defects evidenced by the supplied mobile screenshot:

1. Mission/System Command Center content must have a deterministic, touch-scrollable primary scroll owner.
2. The top command bar must remain usable at tablet-sized CSS viewports and must not expose desktop actions when the product is being operated as a phone-first surface.
3. The application shell must keep the fixed mobile bottom navigation separate from the scrollable content plane.

## Implemented

### Scroll architecture
- App shell is explicitly viewport-bound and `overflow:hidden`.
- Content frame is a zero-minimum flex region with `overflow:hidden`.
- Page host is a zero-minimum flex region with explicit height containment.
- `.kdo-page-scroll` is the sole primary page scroll owner with:
  - `overflow-y:auto`
  - `height/max-height:100%`
  - `-webkit-overflow-scrolling:touch`
  - `touch-action:pan-y`
  - `overscroll-behavior-y:contain`
  - `scrollbar-gutter:stable`
- Mobile page padding accounts for the fixed bottom navigation and safe-area inset.

### Mobile-first top navigation
- Replaced breakpoint-fragile Tailwind visibility coupling in the Navbar with semantic mobile/desktop classes.
- Phone/tablet layouts (<=900px CSS width) now show:
  - menu
  - KDO identity
  - current page context
  - realtime state
  - compact realtime control
  - sign-out
- Desktop-only Mission/Commands action buttons, breadcrumb, authority detail and workspace detail are hidden from the phone-first header at <=900px.
- This prevents the squeezed desktop toolbar visible in the supplied screenshot.

### System Command Center responsive treatment
- Header, evidence state grid, operating flow, domain cards and refresh controls receive stronger mobile constraints.
- At <=900px the operating surface prioritizes readable stacked content.
- At <=520px the surface uses tighter spacing and single-column state/domain presentation.

## Static validation
- App.tsx JSX transpilation: PASS
- Navbar.tsx JSX transpilation: PASS
- MobileBottomNav.tsx JSX transpilation: PASS
- CSS brace balance: PASS
- Mission Center certification: PASS
- Route contract certification: PASS
- Route drift certification: PASS
- Runtime contract certification: PASS
- Authority/posture certification: PASS
- Live-data certification: PASS
- Operational evidence certification: PASS
- Unified surface certification: PASS
- Investigation certification: PASS
- Transaction evidence certification: PASS
- Causality certification: PASS
- Evidence graph certification: PASS

## Environment limitation
A dependency-complete `npm ci` was not available in this execution environment. Therefore the following remain external release gates:

- dependency-backed TypeScript certification
- Vite production build
- production server bundle
- performance budget against `dist/`
- physical Android/iOS browser validation
- screen-reader validation

A direct global `tsc` invocation was attempted but correctly reported missing project dependencies; this is an environment/toolchain limitation rather than evidence of a new source syntax failure. Targeted TSX transpilation of the changed files passed.

## Smartphone acceptance target
At 360–430px CSS width, and at tablet-like widths below 900px, the operator experience should behave as:

**fixed shell → compact header → status/context → scrollable mission content → fixed bottom navigation**

The bottom navigation must never become the scroll owner or permanently obscure the final page content.
