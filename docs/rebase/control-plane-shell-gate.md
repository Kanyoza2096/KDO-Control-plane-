# KDO Control Plane Shell — Gate P1

## Purpose
Establish a reusable resource-oriented UI shell without creating a new authority, execution engine, or data source.

## Canonical resource contract
Every resource surface should expose:

- identity: kind + id
- workspace context when applicable
- health/truth state
- certification lifecycle
- observed-at/evidence freshness
- tabs for Overview, Health, Dependencies, Activity, Evidence, Actions, History, Certification as applicable
- actions only through existing governed command infrastructure

## Authority invariant
The shell is presentation/orchestration only.

`UI → KCPG → Authorization → Action Intent → Action Kernel → Connector/Provider → Receipt → Verification → Evidence → Reconciliation`

The shell MUST NOT call provider APIs directly and MUST NOT become an execution authority.

## Mobile invariant
At <=767px:

- no fixed top navbar
- no fixed bottom navigation
- page content follows normal document flow
- no app-level `overflow:hidden` trapping vertical scroll
- horizontal overflow is allowed only inside intentionally horizontal controls such as tab strips

## Desktop invariant
Desktop may use sticky/contained workspace navigation where it improves operator efficiency, provided the page remains accessible and keyboard navigable.
