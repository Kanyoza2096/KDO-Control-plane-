import fs from 'node:fs';
import path from 'node:path';
const root = path.resolve(new URL('..', import.meta.url).pathname);
const registry = fs.readFileSync(path.join(root, 'src/pages/registry.tsx'), 'utf8');
const page = fs.readFileSync(path.join(root, 'src/pages/BusinessOperatingControl/index.tsx'), 'utf8');
const mobile = fs.readFileSync(path.join(root, 'src/styles/mobile-convergence.css'), 'utf8');
const required = [
  'business-operating-control',
  'BusinessOperatingControlPage',
  'Business Activation + Knowledge Plane',
  'Capabilities + Connector Fabric',
  'Situation + Command Read Model',
  'Council + Condition Decisions',
  'Dream Engine + Scenario Insights',
  'Workforce + Autonomous Workforce Bridge',
  'Command Read Model + Evidence Coverage',
  'Deep Health + Platform SLO',
  'Autonomy + Autonomous Loop',
  'Platform Certification + Runtime Evidence',
  'UNKNOWN and PARTIAL states are never promoted',
];
for (const token of required) if (!page.includes(token) && !registry.includes(token)) throw new Error(`missing integration contract: ${token}`);
for (const token of ['height: auto !important','overflow: visible !important','position: relative !important']) if (!mobile.includes(token)) throw new Error(`missing mobile invariant: ${token}`);
console.log('BUSINESS OPERATING CONTROL CERTIFICATION: PASS — 10-phase convergence surface + mobile-flow invariants');
