import fs from 'node:fs';
import path from 'node:path';
const root = process.cwd();
const page = fs.readFileSync(path.join(root, 'src/pages/AIControlPlane/index.tsx'), 'utf8');
const api = fs.readFileSync(path.join(root, 'src/lib/apiClient.ts'), 'utf8');
const contract = fs.readFileSync(path.join(root, 'src/contracts/aiControlPlane.ts'), 'utf8');
const checks = [
  ['AI resources load from authoritative snapshot endpoint', page.includes('api.getAIControlPlaneSnapshot()') && api.includes("request('/ai-control-plane/snapshot')")],
  ['manual refresh invokes the backend query', /onClick=\{\(\) => void query\.refetch\(\)\}/.test(page)],
  ['refresh control is accessible and disabled while fetching', page.includes('aria-label="Refresh AI control plane from backend"') && page.includes('disabled={query.isFetching}')],
  ['operator can search resources by name and ID', page.includes('aria-label="Search AI control plane resources"') && page.includes('r.name, r.id')],
  ['detail search includes state and provenance', page.includes('r.certification, r.provenance')],
  ['overview search narrows resource kinds', page.includes('visibleKinds') && page.includes('matchingRecords')],
  ['backend failures are surfaced as errors', page.includes('role="alert"') && page.includes('query.error.message')],
  ['projection-only authority boundary remains visible', page.includes('Projection only') && page.includes('does not authorize or execute it')],
  ['missing data remains UNKNOWN', page.includes('emptyAIControlPlaneSnapshot()') && contract.includes("truth: 'UNKNOWN'")],
  ['unknown kinds are not silently shown as zero records', page.includes('UNKNOWN — table not observable')],
  ['no mutation commands added to the AI control plane page', !/dispatchGovernedCommand|execute[A-Z]\w*\(/.test(page)],
  ['no mock or simulated AI resource records added', !/mock (agent|AI resource)|fake (agent|AI resource)|simulated (agent|AI resource)/i.test(page)],
  ['no destructive control is exposed in this projection', !/delete agent|revoke agent|execute agent/i.test(page)],
  ['empty search results are explicitly represented', page.includes('No AI resource kinds match this search') && page.includes('Nothing has been simulated.')],
];
for (const [name, passed] of checks) console.log(`${passed ? 'PASS' : 'FAIL'} ${name}`);
const failed = checks.filter(([, passed]) => !passed);
console.log(`\nPhase 54 checks: ${checks.length - failed.length}/${checks.length} passed`);
if (failed.length) process.exitCode = 1;
