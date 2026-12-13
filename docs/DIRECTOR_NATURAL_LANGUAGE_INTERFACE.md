# Director Natural-Language Mission Interface

## Purpose

Make the Director landing workspace the natural-language entry point for operator objectives while preserving the existing KCPG governance boundary and Director mission lifecycle.

This is not a chatbot that directly controls infrastructure. The language model interprets and discusses operator intent; deterministic KDO services remain responsible for command identity, permissions, policy, mission state, admission, task execution, approvals, reconciliation and audit evidence.

## Current implementation — Phase 168

The Director landing workspace now embeds a natural-language console that:

- Sends operator messages to the existing governed `ai.chat` command with `engine: director`.
- Retains the returned conversation identifier for follow-up messages in the current browser session.
- Optionally requests bounded advisory consultations from selected specialist engines.
- Observes an active collaboration through the existing read-only `GET /director/collaborations` read model.
- Displays the assistant response and workspace evidence provenance when returned by the backend.
- Transfers the operator objective and advisory discussion into the existing Strategy Studio through the existing in-memory Director plan handoff.
- Carries a collaboration run identifier only when a completed run exposes an available recommendation.

The handoff opens the existing proposal composer. It does not create a strategic plan automatically.

## Explicit non-authority guarantees

The natural-language console does not:

- Supply command IDs, operator identity, workspace scope, role, permissions, risk decisions or approvals from model output.
- Dispatch mission admission, task assignment, task execution, recovery, deployment or production mutations.
- Treat a model response or specialist consultation as authoritative system evidence.
- Infer success from missing evidence or an unavailable collaboration feed.
- Change the existing approval, admission or execution lifecycle.

Strategic plan creation remains a separate `director.strategic_plan.create` governed command. Mission staging remains a separate governed transition and is subject to the existing verification and eligibility requirements. Task assignment and execution continue through the existing mission runtime contracts.

## Target architecture

1. **Natural-language interface** — captures objectives, context and constraints; supports clarification and conversation continuity.
2. **Intent interpretation** — turns language into a versioned structured intent object; distinguishes objective, constraints, risk, ambiguity and requested outcome.
3. **Mission compiler** — validates the intent and creates a dependency-aware proposed task graph with acceptance criteria and required evidence.
4. **Capability resolver** — selects only capabilities that are actually registered, enabled, authorized, healthy and suitable for the workspace.
5. **Governance and admission** — evaluates operator identity, tenant/workspace scope, command registration, risk, budget, autonomy policy and human approvals.
6. **Director orchestrator** — admits and coordinates work using the existing durable mission runtime and task lifecycle.
7. **Evidence and recovery** — reconciles events, results, retries and uncertain outcomes without duplicating non-idempotent actions.
8. **Natural-language reporting** — explains verified progress, evidence, failures, uncertainty and pending approvals.

## Remaining engineering work

Phase 168 delivers the first interface and handoff slice, not the complete target architecture. The following require separate contract-backed implementation:

- A versioned intent schema and backend validation contract.
- A mission compiler that maps structured intent into the existing strategic-plan and mission schemas without bypassing governance.
- Explicit capability eligibility evidence for model-assisted planning.
- Durable conversation-to-mission correlation and event-stream integration.
- Model gateway abstraction, provider health, fallback, timeout, cost and token budgets.
- Clarification and cancellation semantics for long-running missions.
- End-to-end tests proving that ambiguous intent, unavailable models, missing evidence, unauthorized commands, duplicate requests and interrupted execution fail safely.

No frontend-only code should invent these backend capabilities. Until those contracts exist and are verified, the console remains an advisory natural-language interface and Strategy Studio handoff.

## Verification

Run:

```bash
npm run test:p168
npm run typecheck
npm run build
```

The focused certification checks that the console uses the existing governed chat command, keeps collaboration observation read-only, carries provenance into the existing plan handoff, and does not call mission admission or execution APIs.


## Phase 169 — Structured intent draft

The Director console now creates a local, versioned `kdo.director.intent.v1` draft from the latest operator objective. It captures the objective, a concise title, a conservative scope hint, operator-authored acceptance criteria and constraints, and keyword-based risk indicators.

- Acceptance criteria are required before the proposal handoff can be prepared.
- Missing scope is surfaced for confirmation in Strategy Studio; it is not guessed.
- Risk indicators are transparent keyword flags, not a formal risk score.
- The draft explicitly records that model validation, capability validation and mission-graph compilation have not occurred.
- The handoff remains an advisory proposal input. The existing governed strategic-plan command remains the only plan-creation path.

This phase does not add a backend intent endpoint or claim to compile mission graphs. Backend schema validation, capability resolution and dependency-aware task graph generation remain unimplemented until their authoritative contracts are available.
