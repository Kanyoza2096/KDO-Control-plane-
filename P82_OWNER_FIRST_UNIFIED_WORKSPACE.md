# Phase 82 — Owner-First Unified Workspace

## Intent

KDO is currently a personal command center for its owner. The primary user experience must optimize for one owner who may combine internal command functions and product-facing capabilities in one workspace. This phase introduces a persisted navigation preference without changing authorization or backend authority.

## Delivered in this phase

- Added persisted `workspaceMode`: `command`, `product`, or `unified`; default is `unified`.
- Added an accessible Owner workspace selector in the navigation sidebar.
- `command` mode omits customer-prefixed product pages from navigation.
- `product` mode prioritizes product workflows (posts, content, social accounts, workflows) and customer capability pages.
- `unified` mode exposes the existing registered page surface.
- If the currently selected page is excluded by the chosen mode, navigation moves to a suitable visible page.
- The UI explicitly states that workspace mode is a layout preference and server permissions remain authoritative.

## Security and truth invariants

- Workspace mode is not an authorization mechanism and does not change backend scopes, role, or command readiness.
- Hiding a route in navigation is not access control; backend endpoints remain responsible for authentication and authorization.
- No operational telemetry, health state, command outcome, or evidence is synthesized by this feature.
- The default `unified` mode preserves access to the existing registered page surface.

## Validation

- `scripts/phase82-owner-workspace-certify.mjs` validates mode persistence, navigation filtering, default-unified behavior, and the explicit authorization boundary.
- Dependency-backed TypeScript/build and live backend E2E still require a suitable installed/runtime environment and are not inferred from static checks.
