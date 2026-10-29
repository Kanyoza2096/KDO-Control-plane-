# P80 — Business Activation Runtime Knowledge Read

The Command Center now demonstrates the next Business Activation boundary: after explicit operator confirmation, the page performs one generalized Knowledge Plane read rather than fan-out reads per category.

The UI shows:
- runtime status (`COVERED` / `MISSING_KNOWLEDGE` / `COVERAGE_GAP`)
- confirmed facts only
- source text spans
- extraction provenance
- explicit refusal/handoff semantics when coverage is absent

The frontend remains a projector/operator surface. It does not become the knowledge authority and does not create a second store or runtime executor.

Mobile behavior remains normal document flow; no fixed mobile navigation or nested fixed-height runtime panel is introduced.

Validation: frontend source-level change only. Full TypeScript build is not claimed because `node_modules` is absent from the cumulative archive.
