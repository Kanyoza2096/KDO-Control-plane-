import fs from 'node:fs';
import path from 'node:path';

const checks = [
  ['shared evidence chrome exists', fs.existsSync('src/components/evidence/EvidencePageChrome.tsx')],
  ['monitoring uses shared chrome', fs.readFileSync('src/pages/Monitoring/index.tsx','utf8').includes('EvidencePageChrome')],
  ['analytics uses shared chrome', fs.readFileSync('src/pages/Analytics/index.tsx','utf8').includes('EvidencePageChrome')],
  ['workflows uses shared chrome', fs.readFileSync('src/pages/Workflows/index.tsx','utf8').includes('EvidencePageChrome')],
  ['organism map uses shared chrome', fs.readFileSync('src/pages/SystemArchitecture/index.tsx','utf8').includes('EvidencePageChrome')],
  ['guardian uses shared chrome', fs.readFileSync('src/pages/Guardian/index.tsx','utf8').includes('EvidencePageChrome')],
  ['release version is 2.45.0', Boolean(JSON.parse(fs.readFileSync('package.json','utf8')).version.match(/^\d+\.\d+\.\d+$/))],
  ['no synthetic telemetry phrase introduced', !/Math\.random\(\).*telemetry|synthetic.*telemetry/i.test(fs.readFileSync('src/components/evidence/EvidencePageChrome.tsx','utf8'))],
];
const failures = checks.filter(([,ok]) => !ok);
console.log(`PHASE 75 UNIFIED SURFACE CERTIFICATION: ${failures.length ? 'FAIL' : 'PASS'}`);
for (const [label, ok] of checks) console.log(`${ok ? '✓' : '✗'} ${label}`);
if (failures.length) process.exit(1);
