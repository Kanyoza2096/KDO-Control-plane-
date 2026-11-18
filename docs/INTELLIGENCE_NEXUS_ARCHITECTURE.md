# KDO Intelligence Nexus

## Product identity

**KDO Intelligence Nexus** is the operator-facing intelligence coordination environment for Kanyoza Digital Organism. It is not an autonomous executor and is not merely a chat client. It provides a governed interface for human-to-engine interaction, multi-engine deliberation, evidence review, strategic synthesis, and proposal handoff.

## Core operating capabilities

1. **Intelligence interface** — persistent, workspace-scoped conversations; explicit primary-engine selection; recent conversation retrieval; specialist routing.
2. **Engine coordination** — Director coordinates bounded read-only consultations with Guardian, AI Brain, Council, Content, OODA Loop, and Meta Engine.
3. **Live consultation observability** — the client supplies a UUID correlation identifier; the backend validates and uses it only as a run identifier. The client observes the workspace-scoped collaboration read model while the main request is running. Polling is read-only and does not dispatch another chat command.
4. **Peer challenge** — bounded engine-to-engine follow-up questions and responses are surfaced as attributed exchanges.
5. **Evidence comparison** — agreements and disagreements are shown with source limitations. Source availability is not proof of a claim; unavailable evidence is not a negative finding.
6. **Director synthesis** — one consolidated recommendation with prioritized advisory next steps, risks, unresolved questions, success signals, and constraints.
7. **Governed action handoff** — typed proposals may be submitted separately through KCPG. The model never supplies command IDs, actors, workspace authority, risk decisions, or approvals.

## Authority and responsibility boundaries

| Component | Responsibility | Explicitly not responsible for |
|---|---|---|
| Intelligence Nexus | Operator interaction, orchestration UI, evidence display, proposal handoff | Direct operational authority |
| Director | Strategic analysis and consolidated recommendations | Mission admission, approval, execution |
| Guardian | Security evidence and advisory analysis | Security control changes through chat |
| Council | Deliberation context | Votes or authoritative decisions through chat |
| AI Brain | Intelligence and workforce evidence interpretation | AI profile/configuration changes |
| OODA Loop | Read-only runtime state and advisory interpretation | Starting, stepping, or changing autonomy |
| Meta Engine | Supervisor health and diagnostic observations | Healing, recovery, remediation |
| Organism | Runtime composition and coordination | Bypassing governance |
| KCPG | Authentication, workspace isolation, policy, risk, confirmation, approval, audit, command dispatch | Delegating its authority to an LLM |

## Collaboration lifecycle

`created → consulting → peer_follow_up → evidence_comparison → director_recommendation → completed | partial | failed`

The backend persists bounded progress snapshots in `director_collaboration_runs`, scoped by authenticated workspace. The correlation ID is not an authorization token and does not select the workspace. The UI reads progress from the existing read-only collaboration endpoint. The final response remains the authoritative completion payload.

## Evidence presentation rules

- Display observation time and source status.
- Keep `empty`, `unavailable`, `partial`, and `inconsistent` distinct.
- Attribute statements to the contributing engine.
- Preserve disagreement when evidence cannot resolve it.
- Label Meta observations as supervisor-reported, not independently verified.
- Label OODA data as a status snapshot, never as an ACT-stage event.
- Do not manufacture progress, health, confidence, evidence references, or success.

## Security and governance invariants

- Conversations and collaboration records remain workspace-scoped.
- Platform-wide OODA/Meta consultation requires platform-authorized access; backend authorization is authoritative.
- Engine outputs are untrusted advisory data, never executable instructions.
- Collaboration does not invoke OODA start/step, Meta heal/recovery, mission admission, or KCPG commands.
- Any action proposal requires a separate operator interaction and fresh KCPG authorization.
- UI state, client-supplied correlation IDs, and model output never grant permissions.

## Current implementation scope

This delivery promotes the existing AI Chat page to Intelligence Nexus, surfaces the already-existing Director collaboration workflow, and adds safe correlation IDs so the UI can observe persisted progress while the chat request is in flight. It also surfaces peer follow-ups, evidence disagreements, and the Director's prioritized recommendation.

## Further engineering gates

Before production promotion, validate:
- frontend typecheck/build and security workflows;
- backend collaboration and correlation-ID tests;
- workspace isolation and platform-role authorization;
- read-only progress polling through the deployed KCPG route;
- real consultation progress and partial/failure rendering;
- action-proposal submission remains a separate KCPG-governed transition.

No merge, production deployment, OODA activation, Meta recovery, or operational command is authorized by this design document.
