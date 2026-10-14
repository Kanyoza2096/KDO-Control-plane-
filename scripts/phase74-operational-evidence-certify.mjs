import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const files = [
  'src/pages/Monitoring/index.tsx',
  'src/pages/WorkflowRuns/index.tsx',
  'src/pages/Analytics/index.tsx',
  'src/pages/Guardian/ThreatGauge.tsx',
  'src/components/ui/EvidenceMetricGrid.tsx',
];
const banned = [
  '128.4M', '18m 42s', '48,000 Est. Views', '94.2%', '14.2 MB', '0.18 ms',
  'SF6 GAS PASS', '1024MB', '100% Isolated', 'eBPF JIT Vectorizer', '142 orgs',
];
let failures = 0;
for (const rel of files) {
  const text = fs.readFileSync(path.join(root, rel), 'utf8');
  for (const literal of banned) {
    if (text.includes(literal)) { console.error(`FAIL fabricated literal ${literal}: ${rel}`); failures++; }
  }
}
const evidence = fs.readFileSync(path.join(root, 'src/components/ui/EvidenceMetricGrid.tsx'), 'utf8');
for (const token of ['OBSERVED', 'DERIVED', 'UNKNOWN', 'ERROR']) {
  if (!evidence.includes(token)) { console.error(`FAIL evidence state missing: ${token}`); failures++; }
}
const checks = [
  ['monitoring backend route', fs.readFileSync(path.join(root, 'src/pages/Monitoring/index.tsx'), 'utf8').includes("api.getMonitoringStats()")],
  ['workflow backend route', fs.readFileSync(path.join(root, 'src/pages/WorkflowRuns/index.tsx'), 'utf8').includes("api.getWorkflowHistory()")],
  ['analytics performance route', fs.readFileSync(path.join(root, 'src/pages/Analytics/index.tsx'), 'utf8').includes("api.getAnalyticsPerformance()")],
  ['guardian backend threat evidence', fs.readFileSync(path.join(root, 'src/pages/Guardian/ThreatGauge.tsx'), 'utf8').includes('metricNum(payload.threat_level')],
];
for (const [name, ok] of checks) { if (!ok) { console.error(`FAIL ${name}`); failures++; } }
console.log(`PHASE 74 OPERATIONAL EVIDENCE CERTIFICATION: ${failures ? 'FAIL' : 'PASS'}`);
if (!failures) for (const [name] of checks) console.log(`✓ ${name}`);
process.exitCode = failures ? 1 : 0;
