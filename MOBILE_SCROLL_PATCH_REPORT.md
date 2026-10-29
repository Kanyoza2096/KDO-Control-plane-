# Mobile Scroll Patch — Command Center

## Issue
Normal command-center pages could not be vertically scrolled by touch on mobile, while Operator Mission Center could scroll.

## Root cause
The normal page transition element (`motion.div`) was also the scroll container. This nested flex/overflow + animation arrangement is fragile on mobile browsers. Operator Mission Center used a plain `div` as its `overflow-y-auto` owner, which explains the behavioral difference.

## Changes
1. `src/App.tsx`
   - Changed the application shell from `min-h-screen` to a bounded dynamic viewport: `h-dvh min-h-dvh max-h-dvh`.
   - Moved scrolling to a plain `.kdo-page-scroll` `div`.
   - Kept Framer Motion only on an inner page wrapper.
   - Added `min-h-full` to the animated page wrapper.
   - Kept `AnimatePresence` with `initial={false}` so initial page mounting does not animate the scroll owner.
2. `src/index.css`
   - Added explicit `margin: 0` to `body`.
   - Made `.kdo-page-scroll` explicitly `min-height: 0`, `overscroll-behavior: contain`, `touch-action: pan-y`, and `-webkit-overflow-scrolling: touch`.

## Validation
- Source changes were applied successfully.
- Full TypeScript/build validation could not be completed because the supplied ZIP has no installed `node_modules`, and dependency installation exceeded the execution window in this environment.
- No existing application files were intentionally removed.
