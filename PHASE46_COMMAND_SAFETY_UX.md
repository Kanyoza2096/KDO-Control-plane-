# KDO Phase 46 — Interaction & Command Safety UX

## Scope
Frontend only. No gateway/backend modifications.

## Implemented
- Explicit command risk levels: low, medium, high, critical.
- High/critical actions require typed `CONFIRM`.
- Double-submit prevention while submitting or verified.
- Explicit command lifecycle UI.
- Correlation ID generated for submission intent.
- Safe cancellation and Escape-key handling.
- Focus is moved into the confirmation control when the dialog opens.
- Modal semantics use `role=dialog`, `aria-modal`, labelled controls, and visible keyboard focus.
- Terminal states cannot be accidentally resubmitted.
- Uncertain outcome is displayed as uncertain rather than success.

## Safety invariants
1. A command cannot submit twice while already submitting.
2. A verified command cannot be submitted again from the same safety state.
3. High and critical commands cannot submit without exact confirmation.
4. Acknowledgement is not verification.
5. Uncertain is never presented as successful.

## Complexity
All state transitions and validation are O(1). UI rendering is O(1) relative to the command itself.

## Production gate
Release certification requires unit tests for all risk/phase combinations, integration tests against the existing command boundary, keyboard/focus accessibility tests, and fault injection for duplicate clicks, network loss after submission, acknowledgement without verification, and uncertain outcomes.
