# P57 — AI Control Plane Resource Model

## Purpose

P57 promotes KDO's existing AI/worker concepts into a first-class, governed resource plane inspired by modern AI command-center patterns without introducing a second execution or authorization authority.

## Canonical resource vocabulary

- Agent
- AI Team
- Model
- Tool / MCP-style tool
- AI Policy
- AI Budget
- AI Run
- AI Decision
- Worker (existing KDO resource)

## Authority boundary

```text
AI proposal
  ↓
Deterministic policy evaluation
  ↓
Authoritative authorization
  ↓
KCPG
  ↓
ActionIntent
  ↓
Action Kernel
```

The Command Center is a projection/operator surface. AI resource metadata cannot grant permission, activate a provider, execute a tool, or bypass the Action Kernel.

## Truth rules

- Authoritative records are observed when exposed by the backend.
- Missing records remain UNKNOWN.
- Model selection is not authorization.
- Agent identity is not authorization.
- Tool declaration is not execution authority.
- AI runs use the canonical P56 Run Model.
- Workspace scope must agree with authoritative session state.

## Implementation

- `src/contracts/aiControlPlane.ts`
- `src/pages/AIControlPlane/index.tsx`
- `src/lib/controlPlaneResources.ts`
- registry entry: `ai-control-plane`
- `scripts/p57-ai-control-plane-certify.mjs`

The page deliberately shows UNKNOWN when authoritative AI inventory is not exposed. No simulated AI resources were added.
