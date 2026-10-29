# P6 — Security & Governance Plane

This release converges Security, Governance Operations, Tenants, Workspaces, and Users into one operator resource without creating a second authority.

## Canonical resource

`Security & Governance`

Tabs: Overview, Identity, Authorization, Isolation, Privileged Access, Evidence, Certification.

## Authority invariant

The browser observes authoritative backend state and requests governed operations. It never grants roles, authorizes operations, certifies security, or becomes the source of truth.

## Truth invariant

Missing security/governance evidence remains `UNKNOWN` / `NOT EXPOSED`; the UI does not convert absence into healthy, secure, certified, or zero-risk.

## Compatibility

Existing Security, Governance Operations, Tenants, Workspaces, and Users pages remain in the project but are legacy/non-primary navigation surfaces. Their identifiers remain resolvable through aliases.

## Scope

This is a Command Center application change only. Backend and KCPG are not modified by this archive.
