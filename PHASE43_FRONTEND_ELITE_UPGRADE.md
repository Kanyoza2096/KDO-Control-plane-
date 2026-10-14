# KDO Phase 43 — High-Performance Rendering & Data Virtualization

## Scope
Frontend only. No gateway/backend modifications.

## Implemented
- Added a dependency-free virtual-window calculation primitive.
- Added a high-volume evidence stream renderer backed by the Phase 41 evidence domain.
- Uses fixed row geometry, overscan, and viewport-aware rendering.
- Memoizes individual evidence rows.
- Uses stable callbacks to reduce avoidable child renders.
- Uses ResizeObserver when available to adapt the viewport.
- Uses overscroll containment to prevent nested scroll chaining.
- Preserves the Phase 41 truth invariant: rendering optimization never synthesizes data.

## Complexity
For N records, the virtual-window calculation is O(1). The timeline renders O(V + O) records where V is the visible viewport rows and O is the fixed overscan window. Memory used by rendered DOM rows is therefore bounded independently of total record count.

The existing filtering/sorting layer may still be O(N log N) because the evidence selector sorts the source records. This phase intentionally isolates the rendering bottleneck first. A future phase can move sorting/indexing to incremental ingestion or a worker if required.

## Resilience
If ResizeObserver is unavailable, the component retains a safe default viewport height. Invalid virtualization inputs return an empty window rather than producing invalid DOM geometry.

## Performance target
The renderer is designed to keep DOM cardinality bounded even when the backing evidence set grows to tens or hundreds of thousands of records. Production certification still requires browser profiling on representative hardware and real datasets.
