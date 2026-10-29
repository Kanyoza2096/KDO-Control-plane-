import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const checks = [
  ['canonical run schema exists', read('src/contracts/runModel.ts').includes("schema: 'kdo.run/v1'"), 'kdo.run/v1 contract missing'],
  ['run model is projection only', read('src/contracts/runModel.ts').includes('execution engine') && read('src/contracts/runModel.ts').includes('authorization authority'), 'projection boundary missing'],
  ['workflow history is canonical source', read('src/pages/WorkflowRuns/index.tsx').includes('api.getWorkflowHistory()'), 'workflow history source missing'],
  ['run status normalization is explicit', read('src/contracts/runModel.ts').includes('normalizeStatus'), 'status normalization missing'],
  ['unknown state is preserved', read('src/contracts/runModel.ts').includes("|| 'UNKNOWN'"), 'unknown state handling missing'],
  ['receipt is separate evidence', read('src/contracts/runModel.ts').includes('receiptObserved'), 'receipt evidence field missing'],
  ['verification is separate evidence', read('src/contracts/runModel.ts').includes('verificationObserved'), 'verification evidence field missing'],
  ['reconciliation is separate evidence', read('src/contracts/runModel.ts').includes('reconciled'), 'reconciliation evidence field missing'],
  ['workflowruns page uses canonical normalizer', read('src/pages/WorkflowRuns/index.tsx').includes('normalizeRunCollection'), 'page not using canonical normalizer'],
  ['no run dispatcher in canonical page', !/dispatchGovernedCommand|triggerWorkflow|recoverFailureRun|verifyFailureRun/.test(read('src/pages/WorkflowRuns/index.tsx')), 'run page contains execution mutation'],
];
let failed = 0;
for (const [name, ok, reason] of checks) {
  console.log(`${ok ? 'PASS' : 'FAIL'} — ${name}${ok ? '' : `: ${reason}`}`);
  if (!ok) failed++;
}
console.log(`P56 certification: ${checks.length - failed}/${checks.length} PASS`);
if (failed) process.exit(1);
