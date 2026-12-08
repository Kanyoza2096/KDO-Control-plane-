# Upstream source and provenance

This application is an **isolated adoption trial**. It is a substantial copy of
the Builderz Labs Mission Control application, rebranded and adapted for KDO.
It runs independently from the root KDO Vite application and does not replace
or modify it.

## Source

| Field | Value |
| --- | --- |
| Upstream project | Builderz Labs Mission Control |
| Source URL | https://github.com/builderz-labs/mission-control |
| Pinned commit | `60e80e1e8efa55bf08dadf43504d1074dfae6b58` |
| Upstream version | v2.4.0 plus subsequent commits as audited |
| License | MIT — Copyright (c) 2026 Builderz Labs |
| Local path | `apps/kdo-command-center/` |
| Adoption branch | `replatform/mission-control-kdo-frontend` |

The upstream `LICENSE` file is preserved verbatim at
`apps/kdo-command-center/LICENSE`. Required copyright and permission notices for
all copied substantial portions are retained there and summarised in
`THIRD_PARTY_NOTICES.md`.

## Local modifications

This is a modified copy. KDO changes include:

1. **Rebranding.** Product title, metadata, icons, visible naming, and
   navigation branding are changed to "KDO Command Center". Builderz Labs and
   Mission Control names, logos, and trademarks are not used as KDO product
   branding.
2. **KDO adapter boundary.** A typed adapter (`src/lib/kdo/`) projects the
   verified KCPG session and read-only endpoints. The upstream data plane is
   not used by the UI in this build.
3. **Upstream runtime disabled.** The built-in SQLite database, local agent and
   task runtime, local gateway, terminal/node-pty, filesystem access, and other
   privileged upstream APIs are disabled by middleware and runtime guards.
4. **Capability gating.** Every upstream panel is mapped to Keep / Adapt /
   Rewrite / Disable in `docs/KDO_MIGRATION_MAPPING.md`. Panels without a
   confirmed KDO contract render an explicit "not connected" state instead of
   calling upstream APIs.
5. **Honest data policy.** No metrics, agent presence, task state, activity,
   costs, health, audit evidence, mission progress, schedules, or approvals are
   fabricated. Unknown or unconnected values render as unknown/unavailable.
6. **Removed artifacts.** Upstream install/deploy scripts, container files,
   CI workflows, standalone release tooling, screenshots, and marketing assets
   are not copied.

## Trademark disclaimer

KDO Command Center is an independent KDO product. It is not affiliated with,
endorsed by, or sponsored by Builderz Labs. "Builderz Labs" and "Mission
Control" are used here only to identify the upstream open-source source in
accordance with the MIT license and for accurate attribution. No Builderz Labs
or Mission Control logo or trademark is used as KDO product branding.
