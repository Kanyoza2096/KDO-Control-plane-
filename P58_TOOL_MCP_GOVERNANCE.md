# P58 — Tool & MCP Governance

## Objective

Make tools and MCP-style capabilities first-class governed resources without allowing the tool registry, AI policy layer, transport, or AI worker to become a second execution or authorization authority.

## Canonical boundary

```text
AI proposal
  ↓
Tool policy evaluation
  ↓
Authoritative authorization
  ↓
KCPG
  ↓
ActionIntent
  ↓
Action Kernel
  ↓
Tool / Connector provider
  ↓
Receipt
  ↓
Verification
  ↓
Reconciliation
```

## Safety rules

1. Tool registration never grants execution authority.
2. MCP is an interoperability transport, not an authorization boundary.
3. Tool scope is constrained by workspace, capability and resource policy.
4. AI policy evaluation never replaces authoritative authorization.
5. Consequential invocations use the canonical KCPG → Action Kernel path.
6. A provider/tool receipt is evidence, not proof of final state.
7. Verification and reconciliation remain distinct evidence stages.
8. Revocation fails closed for new consequential invocations.
9. Missing authoritative tool inventory remains `UNKNOWN`.
10. Invocation evidence links to the canonical Run/Transaction model when available.

## Operator model

The Command Center provides a projection of tool registration, trust, lifecycle, scope and invocation evidence. It does not directly invoke tools.

## Certification

P58 certification: **12/12 PASS**.

Full TypeScript build is not claimed when the cumulative archive does not contain installed `node_modules`.
