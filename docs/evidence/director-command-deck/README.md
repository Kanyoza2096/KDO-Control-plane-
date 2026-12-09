# Director command deck visual evidence

These images are fixture renders, not live telemetry. Every frame is labelled
`FIXTURE DATA · NOT LIVE TELEMETRY` so it cannot be mistaken for production state.

The fixture exercises the real Director deck components with explicit source states,
mission records, attention items, timeline signals and the governance boundary. It does
not exercise authenticated gateway responses or governed command dispatch.

| Viewport | Image | Width | Horizontal overflow |
| --- | --- | ---: | --- |
| Desktop | `desktop-1440.png` | 1440 | none (`scrollWidth = clientWidth = 1440`) |
| Tablet | `tablet-1024.png` | 1024 | none (`scrollWidth = clientWidth = 1024`) |
| Mobile | `mobile-390.png` | 390 | none (`scrollWidth = clientWidth = 390`) |

Additional checks performed during review:

- 320 px: `scrollWidth = clientWidth = 320`.
- 768 px: `scrollWidth = clientWidth = 768`.

The screenshots were captured with headless Chromium using CDP device-metrics
emulation, then rendered from the Vite SSR harness. The harness is intentionally not
committed because it contains fixture data; the checked-in certification script covers
the truth-state and governance invariants.
