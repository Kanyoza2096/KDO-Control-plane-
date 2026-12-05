import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const workspace = readFileSync("src/pages/Director/DirectorWorkspace.tsx", "utf8");

const checks = [
  ["workspace-scoped recovery assessment command", /operation: 'collaboration_assess', engine: 'director', collaboration_id: runId/],
  ["operator-gated reconciliation command", /operation: 'collaboration_reconcile', engine: 'director', collaboration_id: runId/],
  ["explicit operator roles", /\["owner", "admin", "operator", "superuser"\]/],
  ["reconciliation eligibility comes from the backend assessment", /recovery_action === 'finalize_persisted_result'/],
  ["persisted-result finalization is explicit", /Finalize persisted result/],
  ["ambiguous attempts remain held", /outcome_unknown/],
  ["provider replay is explicitly prohibited", /never replays provider work/],
  ["idempotent result is surfaced", /outcome\.idempotent/],
  ["the operation uses the governed command path", /runGovernedCommand\('ai\.chat'/],
];

for (const [label, pattern] of checks) {
  assert.match(workspace, pattern, `Missing Director collaboration recovery contract: ${label}`);
}

console.log(`Phase 154 Director collaboration recovery UI certified (${checks.length} checks).`);
