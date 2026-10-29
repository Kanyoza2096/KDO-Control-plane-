import fs from 'node:fs';
import assert from 'node:assert/strict';

const monitoring = fs.readFileSync('src/pages/Monitoring/index.tsx', 'utf8');
const incidents = fs.readFileSync('src/pages/IncidentCenter/IncidentFeed.tsx', 'utf8');
const incidentPage = fs.readFileSync('src/pages/IncidentCenter/index.tsx', 'utf8');
const checks = [
  ['monitoring resource search is state-bound', /resourceSearch/.test(monitoring) && /setResourceSearch\(event\.target\.value\)/.test(monitoring)],
  ['monitoring resource status filter is state-bound', /setResourceScope\('attention'\)/.test(monitoring) && /matchesScope/.test(monitoring)],
  ['resource rows open a detail inspector', /setSelectedResource\(row\)/.test(monitoring) && /role="dialog"/.test(monitoring)],
  ['detail inspector labels observations read-only', /Backend observation · read only/.test(monitoring)],
  ['history sample window is interactive', /setHistoryWindow\(windowSize\)/.test(monitoring) && /values\.slice\(-historyWindow\)/.test(monitoring)],
  ['incident status scopes and search are functional', /setIncidentScope\(scope\)/.test(incidents) && /setIncidentSearch\(event\.target\.value\)/.test(incidents)],
  ['incident refresh calls authoritative backend API', /api\.getMetaIncidents\(\)/.test(incidents) && /setIncidents\(rows\.map/.test(incidents)],
  ['incident refresh exposes pending and failure feedback', /setIsRefreshing\(true\)/.test(incidents) && /Incident refresh FAILED/.test(incidents)],
  ['incident remediation retains governed command path', /runGovernedCommand\('meta\.incident\.resolve'/.test(incidents) && /confirmAction\(/.test(incidents)],
  ['incident page does not show a disconnected generic filter bar', !/EnterpriseFilterBar/.test(incidentPage)],
];
for (const [name, pass] of checks) {
  assert.ok(pass, `FAIL ${name}`);
  console.log(`PASS ${name}`);
}
console.log(`P76 INTERACTIVE OPERATOR WORKSPACES: PASS — ${checks.length}/${checks.length} structural checks`);
