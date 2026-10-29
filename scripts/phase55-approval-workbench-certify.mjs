import fs from 'node:fs';
const page = fs.readFileSync('src/pages/ApprovalWorkbench/index.tsx', 'utf8');
const registry = fs.readFileSync('src/pages/registry.tsx', 'utf8');
const api = fs.readFileSync('src/lib/apiClient.ts', 'utf8');
const evidence = fs.readFileSync('src/pages/ExecutionEvidence/index.tsx', 'utf8');
const checks = [
  ['Approval Workbench is registered as a critical governance page', /id: 'approval-workbench'.*label: 'Approval Workbench'.*tier: 'critical'.*level: 'governance'/s.test(registry)],
  ['approval queue loads from the existing Director approvals API', page.includes('api.getDirectorApprovals()') && api.includes("request(directorUrl('/approvals'))")],
  ['queue supports search across identifiers and operational context', page.includes('Search ID, title, state, risk, workspace') && page.includes('useMemo')],
  ['empty queue and unknown payload shape are distinguished', page.includes('The backend returned no approval records.') && page.includes('payload shape is not recognized')],
  ['approve and reject use governed command helpers', page.includes('api.approveDirectorTask(id)') && page.includes('api.rejectDirectorTask(id)') && api.includes("dispatchGovernedCommand('director.task.approve'") && api.includes("dispatchGovernedCommand('director.task.reject'")],
  ['decision controls require explicit pending status and an identifier', page.includes('if (!id)') && page.includes('if (!isPending(row))')],
  ['operator confirmation is required before a decision command', page.includes('window.confirm(')],
  ['mutation response is not misrepresented as execution success', page.includes('does not independently prove downstream execution')],
  ['source records can be inspected without synthetic fields', page.includes('Inspect source record') && page.includes('JSON.stringify(row,null,2)')],
  ['backend failures are surfaced to assistive technology', page.includes('role="alert"') && page.includes('setError(cause instanceof Error')],
  ['execution evidence remains observational', evidence.includes('backend evidence endpoint is observational only') && evidence.includes('getActionIntentExecutionEvidence') && evidence.includes('getDecisionExecutionEvidence')],
  ['no mock or simulated approval data introduced', !/mock (approval|task)|simulated (approval|task)|fake (approval|task)/i.test(page)],
];
for (const [name, passed] of checks) console.log(`${passed ? 'PASS' : 'FAIL'} ${name}`);
const failed = checks.filter(([, passed]) => !passed);
console.log(`\nPhase 55 checks: ${checks.length - failed.length}/${checks.length} passed`);
if (failed.length) process.exitCode = 1;
