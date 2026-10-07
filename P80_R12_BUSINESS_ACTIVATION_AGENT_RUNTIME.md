# P81 / R12 — Business Activation Agent Runtime

The Command Center Business Activation surface now includes a read-only **Ask KDO** runtime boundary.

## Behavior
- The operator can ask a natural-language business question after confirming knowledge.
- The request goes to the canonical backend Business Activation Agent Runtime endpoint.
- A grounded answer is shown only when confirmed/current Knowledge Plane facts cover the question.
- The UI displays provenance from the returned source span and extraction ID.
- Missing knowledge is displayed as refusal/handoff rather than a guessed answer.
- Ambiguous scope is displayed as a coverage gap rather than silently choosing a category.

## Mobile
The new surface uses normal document flow and responsive flex layout. No fixed header, fixed bottom bar, or nested fixed-height scroll container was introduced.

## Authority boundary
This is a read/projection surface. It does not execute actions, authorize actions, write knowledge, or create a second runtime authority.
