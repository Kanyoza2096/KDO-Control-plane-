import fs from 'node:fs';
import path from 'node:path';
const root = process.cwd();
const page = fs.readFileSync(path.join(root, 'src/pages/Competitors/index.tsx'), 'utf8');
const checks = [
  ['uses actual competitor backend endpoint', page.includes('api.getCompetitorsList()')],
  ['uses actual content-gap backend endpoint', page.includes('api.getCompetitorGaps()')],
  ['uses actual opportunity backend endpoint', page.includes('api.getCompetitorOpportunities()')],
  ['independent source failures use allSettled', page.includes('Promise.allSettled(')],
  ['source errors are surfaced to operator', page.includes('role="alert"') && page.includes('source unavailable.')],
  ['manual refresh invokes real loader', /onClick=\{\(\) => void loadData\(true\)\}/.test(page)],
  ['refresh has an accessible label', page.includes('aria-label="Refresh competitor intelligence from backend"')],
  ['search input is controlled and accessible', /value=\{query\} onChange=\{\(event\) => setQuery\(event\.target\.value\)\}/.test(page) && page.includes('aria-label="Search competitor intelligence"')],
  ['search filters competitor rows', page.includes('filteredCompetitors') && page.includes('setCompetitors')],
  ['search filters content gaps', page.includes('filteredGaps')],
  ['search filters opportunities', page.includes('filteredOpportunities')],
  ['unknown share-of-voice remains nullable', /numericShare !== null && Number\.isFinite\(numericShare\) \? numericShare : null/.test(page)],
  ['unknown impact remains nullable', /parsedImpact !== null && Number\.isFinite\(parsedImpact\) \? parsedImpact : null/.test(page)],
  ['no periodic polling timer remains', !page.includes('setInterval(')],
  ['no synthetic telemetry fallback added', !/mock competitor|fake competitor|simulated competitor/i.test(page)],
  ['empty state explicitly says no simulation', page.includes('Nothing has been simulated.')],
];
for (const [name, passed] of checks) console.log(`${passed ? 'PASS' : 'FAIL'} ${name}`);
const failed = checks.filter(([, passed]) => !passed);
console.log(`\nPhase 53 checks: ${checks.length - failed.length}/${checks.length} passed`);
if (failed.length) process.exitCode = 1;
