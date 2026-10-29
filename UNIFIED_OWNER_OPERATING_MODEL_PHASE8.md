# KDO Phase 8 — Unified Owner Operating Model

**Purpose:** establish the intended product boundary for KDO Command Center: it is the owner's complete working application for operating KDO, not a testing-only console and not merely a monitoring dashboard.

## Product rule

The owner/operator must be able to perform, from the Command Center, every supported customer workflow and every owner/operator administration workflow that the backend exposes and the owner's permissions authorize. The owner should not need to switch to a separate customer app to use customer-domain capabilities.

A future customer app is a deliberately scoped presentation of selected customer workflows. It should reuse the same authoritative backend services and business rules where appropriate; it must not become a second implementation of business logic. The Command Center remains the full owner/operator application.

## Target architecture

```text
                         KDO PLATFORM
                              |
                 Authoritative backend services
           (identity, business rules, data, workflows)
                    /                     \
                   /                       \
      KDO Command Center              Future customer app
      Full owner workspace            Selected customer workflows
      - customer workflows            - customer-safe workflows
      - operations & governance        - self-service experience
      - configuration & support       - tenant-scoped access
      - observability & audit
                   \                       /
                    \---- shared services --/
```

The frontend is a client of the backend, not the authority for access, business rules, or transaction outcomes. Shared services do not imply shared privileges: server-side identity, role, tenant/workspace scope, policy, and data ownership checks remain mandatory on every request.

## Capability lifecycle

Each capability is tracked independently across these dimensions; one status must not be used as a substitute for another.

- **Implemented:** a usable Command Center workflow exists.
- **Backend-bound:** the workflow calls the intended authoritative service, not a mock or local-only state.
- **Operationally verified:** success, validation, permission denial, service failure, retry, and recovery have been exercised with evidence.
- **Owner-usable:** the owner's actual role and scope permit the intended operation.
- **Customer eligible:** the capability is appropriate for customer exposure; this is a product decision, not an automatic consequence of owner availability.
- **Customer parity verified:** an existing customer workflow has been compared and the Command Center equivalent has passed the agreed tests.
- **Customer exposed:** the separately shipped customer app actually exposes it.

Missing evidence means **unknown / unassessed**, not pass. Page registration and component presence prove source structure only.

## Execution policy

1. Use the real backend operation when it is connected, authorized, and intended for live use; do not silently substitute a demo or test simulation.
2. Clearly label simulated, disconnected, stale, and live states. Never present mock outcomes as real execution.
3. Apply backend authorization on every request, even when the user interface hides a control.
4. For irreversible, financial, security-sensitive, or high-blast-radius actions, require the appropriate confirmation, policy checks, idempotency, durable transaction receipt, authoritative outcome verification, and audit record.
5. Separate safe preflight/simulation from live execution, but do not make preflight the only available workflow when a real, authorized operation is supported.
6. A customer app must call the same backend contracts and validation rules where appropriate; it must not trust the Command Center's client-side checks.

## Required capability record

Every customer-domain workflow discovered in backend contracts or the customer app should have a record containing:

- stable capability ID and business description;
- customer workflow/source reference, if one exists;
- Command Center page and action entry point;
- authoritative backend service, operation/route, and contract version;
- input/output schema and validation behavior;
- identity, role, tenant/workspace, and policy requirements;
- lifecycle statuses listed above;
- evidence for success, invalid input, forbidden access, timeout/failure, retry/idempotency, and recovery;
- exposure decision and owner accountable for it.

## Current evidence boundary

This source archive contains the Command Center UI and its page registry. The separate customer app source and the external KCPG gateway/Python core are not included in this UI archive. Therefore this phase defines the operating model and creates a traceability gate; it does **not** claim complete customer-feature parity or prove that every UI action reaches a live backend. Those claims require the missing repositories/contracts and execution evidence.

## Next implementation sequence

1. Import the actual KCPG command/route registry and backend API contracts.
2. Inventory all customer-domain workflows from the customer app or its approved feature manifest.
3. Map each workflow to a Command Center page/action and authoritative backend operation.
4. Implement missing Command Center entry points by reusing existing services and policy, not by inventing parallel business logic.
5. Run contract and end-to-end tests with owner and restricted-role identities, including tenant/workspace isolation.
6. Produce an evidence-based gap report; only then mark parity verified.
7. When requested, build the customer app as a selected subset of the same service capabilities.
