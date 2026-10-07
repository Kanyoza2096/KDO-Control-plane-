# P77 — Business Activation Review Loop

## Purpose

Turn the P76 extraction projection into a usable operator teaching/review loop without crossing the Knowledge persistence boundary.

## Delivered

- Inline fact review cards.
- Source-span evidence: “You said …”.
- Per-fact correction input.
- Scoped re-extraction for `business_hours` or `refund_policy`.
- Free-form clarification answers.
- Confirmation gate disabled while clarification exists.
- Session review confirmation state.
- Explicit Phase 5 persistence boundary messaging.
- Backend review endpoint integrated through the existing KCPG/backend request surface.

## Authority

The Command Center remains a projector/operator surface. R8 adds no execution authority, no Knowledge authority, no second ledger, and no direct provider mutation.

## Mobile

The review loop uses normal document flow and responsive flex layouts. It does not introduce fixed-height review panels or nested scrolling containers.
