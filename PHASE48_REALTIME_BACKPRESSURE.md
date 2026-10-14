# KDO Phase 48 — Realtime UX & Event Backpressure

## Scope
Frontend only. No gateway/backend modifications.

## Objective
Prevent high-volume realtime streams from overwhelming the browser, main thread, React reconciliation, or operator attention.

## Implemented
- Bounded realtime queue with a 2,000-event ceiling.
- Monotonic sequence validation.
- Duplicate/out-of-order event rejection.
- Bounded drain batches of 100 events.
- 50ms flush budget.
- Same-type burst coalescing within a 100ms window.
- Explicit dropped/coalesced/processed metrics.
- Operator-visible realtime load indicator.
- Queue saturation signal.
- No unbounded in-memory buffering.

## Behavior under burst load
Incoming events are accepted into a bounded queue. When capacity is exhausted, the oldest queued event is evicted rather than allowing unbounded memory growth. Draining is bounded, so one burst cannot monopolize the render loop.

## Complexity
- Ingest: O(1) amortized.
- Queue size: O(1).
- Drain: O(B), where B <= 100.
- Memory: O(Q), where Q <= 2,000 queued events.

## Important product constraint
Coalescing is intentionally conservative and only applies to adjacent events with the same event type inside the configured time window. Domain-specific events requiring every transition must bypass coalescing at their integration boundary.

## Production gate
Requires browser profiling at 1k/5k/10k events per second, React commit-duration measurement, memory-pressure tests, sequence-gap tests, and domain-specific validation that coalescing never removes a semantically required transition.
