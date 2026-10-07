# KDO Phase 50 — Accessibility & Human-Factors Engineering

## Scope
Frontend only. No gateway/backend modifications.

## Objective
Make the operator interface safe and usable under keyboard-only, screen-reader, reduced-motion, high-density, and high-pressure operating conditions.

## Implemented
- Central focus-ring and touch-target tokens.
- Reduced-motion utility conventions.
- Sanitized live-region announcements.
- Severity-aware polite/assertive announcement priority.
- Accessible icon-only button primitive requiring a visible semantic label.
- Keyboard hint primitive.
- Skip-navigation link.
- Reduced-motion boundary primitive.

## Human-factors principles
1. Critical information is communicated with text/icon semantics, not color alone.
2. Important state changes can be announced to assistive technology.
3. Keyboard users receive a deterministic route to main content.
4. Icon-only actions expose accessible names.
5. Interactive targets have a minimum 40px dimension in the shared primitive.
6. Motion is treated as optional, not required for comprehension.

## Complexity
Accessibility helpers are O(1) for fixed metadata and O(n) for bounded announcement text normalization.

## Production gate
Run automated accessibility checks plus manual keyboard and screen-reader verification. Validate focus order, focus trapping in modal workflows, escape behavior, announcement timing, contrast, zoom/reflow at 200–400%, reduced-motion behavior, and dense-table navigation.
