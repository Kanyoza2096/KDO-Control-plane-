# P121–P125 UI Excellence Report — KDO v2.68.0

## Scope

- **P121 — Mission Control hierarchy:** preserve the authoritative-situation framing and unknown-state semantics; improve resilience for long workspace IDs and values.
- **P122 — Director refresh truth:** failed or malformed task payloads are no longer presented as a zero-task observation. Partial source failures are called out in the refresh result.
- **P123 — Subsystem accessibility and truth:** expose keyboard-accessible subsystem selection, map status to explicit state tones, and remove unsupported “orbital torus” topology claims from the status footer.
- **P124 — Responsive consistency:** improve narrow-screen layout, wrapping, focus visibility, and reduced-motion behavior.
- **P125 — Release certification:** align package, lockfile, metadata and release checks at v2.68.0; register the new phase gates.

## Truth and safety guarantees

No new operational metrics, health states, events, topology nodes, task records, or execution outcomes were fabricated. Unknown values remain unknown. Existing governed command boundaries were not bypassed. The subsystem “Recalibrate” control is unchanged and must be verified against its runtime handler before treating it as a backend mutation.

## Verification limits

The phase scripts are static source/metadata assertions, not a browser-rendered visual regression suite. Passing them does not prove the app builds, backend routes are reachable, or a live command succeeds. Build/typecheck and live integration results are reported separately in the delivery summary.
