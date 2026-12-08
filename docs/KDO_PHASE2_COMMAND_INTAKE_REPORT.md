# KDO Phase 2 — Governed Command Intake

Status: **implemented and verified on `feat/elite-command-intake`.** No merge or deployment performed.

## Outcome

A new primary route, `command-intake`, implements the required sequence:

`UNDERSTAND → PREVIEW → ADMIT → EXECUTE → VERIFY`

It does not add an AI model, a second transport, or a parallel authority path.

## What is real

- **Understanding** is deterministic token matching over the registered governed command catalogue. It returns only real commands, with their real risk, role, scope and workspace requirements. An unsupported objective returns no candidates.
- **Preview** shows the selected command's declared contract and evaluates admission gates from the authoritative session projection: command readiness, role, scopes, workspace binding, Guardian posture, live KCPG registration, risk/role contract match, lifecycle and explicit acknowledgement.
- **Admission** is blocked unless every gate passes. Non-safe commands also require an explicit risk acknowledgement.
- **Execution** calls the existing `runGovernedCommand` pipeline. That pipeline revalidates the authoritative session, rechecks role/scopes/workspace/autonomy, requires live KCPG advertisement, verifies the gateway risk/role/scope contract, obtains operator confirmation, and dispatches with an idempotency key.
- **Verification** reports the returned lifecycle, verification status, transaction id and correlation id. A dispatch acknowledgement is explicitly labelled as not proof of completion.
- **STOP** is offered only where a semantically direct cancellation command exists. Today that is `director.start → director.stop`. Every other command shows `STOP unavailable` and states that no cancellation contract is registered. The UI never pretends to cancel.

## What is deliberately not fabricated

- No cost or time estimates are shown. The browser command registry does not publish cost or duration contracts, so the intake does not invent them.
- No parameter schema is invented. Operators supply a JSON object; the gateway remains the validator.
- No health, progress or success is inferred from configuration. Unknown gateway registration blocks admission.
- No agent, specialist or delegation recommendation is shown. Those capabilities are not part of the governed command contract.

## Files

- `src/pages/CommandIntake/index.tsx` — five-stage intake surface
- `src/lib/commandIntake.ts` — deterministic interpretation, admission gates and cancellation map
- `src/lib/controlPlaneCommands.ts` — deduplicated `listGovernedCommands()` / `getGovernedCommand()` exports
- `src/pages/registry.tsx` — `command-intake` route and `intake` aliases
- `src/lib/pageContractAlignment.ts` — conservative backend-bound contract record
- `src/components/layout/Sidebar.tsx` — OWNER CORE navigation entry
- `scripts/phase161-command-intake-certify.mjs`
- `package.json` — `test:p161`

## Verification executed

| Gate | Command | Result |
| --- | --- | --- |
| Intake certification | `npm run test:p161` | Passed: 44 canonical commands, interpretation, all admission gates, cancellation map |
| Shell truth certification | `npm run test:p160` | Passed: 118 routes, 49 aliases |
| TypeScript | `npm run typecheck` | Passed |
| Production build | `npx vite build` | Passed (existing chunk-size warnings only) |
| Governed mutation regression | `node scripts/governed-mutation-certify.mjs` | Passed |
| Authority fail-closed regression | `node scripts/phase126-authority-fail-closed-certify.mjs` | Passed |
| Director projection regression | `npm run test:p158` | Passed |

Visual QA was performed against a temporary same-origin mock gateway (session active, registry advertised, no dispatch endpoint). It confirmed the page renders, the stage rail advances, candidates appear, and admission gates display pass/fail/unknown states. The mock server was not added to the repository.

## Security and governance preserved

- No new API client method, endpoint or credential path.
- No direct page mutation transport.
- No bypass of KCPG advertisement, role, scope, workspace, Guardian, autonomy or confirmation checks.
- No change to Action Kernel, approvals, audit, reconciliation, task revision, repository pinning or sandbox isolation.
- Recommendations and interpretations remain advisory until governed admission.

## Known limitations

- Cancellation is available only for `director.start`. Other commands have no registered cancellation contract and are labelled unavailable.
- The intake does not know command-specific parameter schemas; invalid or incomplete parameters are rejected by the gateway.
- The live registry must advertise a command before admission. In an environment without a gateway, the page remains inspectable but cannot dispatch.
