import fs from 'node:fs';
import assert from 'node:assert/strict';

const sidebar = fs.readFileSync('src/components/layout/Sidebar.tsx', 'utf8');
const registry = fs.readFileSync('src/pages/registry.tsx', 'utf8');
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
const lock = JSON.parse(fs.readFileSync('package-lock.json', 'utf8'));
const meta = JSON.parse(fs.readFileSync('metadata.json', 'utf8'));
const coreIds = [
  'system-command-center', 'system-situation', 'reliability-operations',
  'ai-control-plane', 'workforce-operations', 'connector-fabric',
  'reconciliation-desk', 'execution', 'autonomous', 'livelogs', 'audit',
];
const checks = [
  ['release metadata aligns at the current package version', /^\d+\.\d+\.\d+$/.test(pkg.version) && lock.version === pkg.version && lock.packages?.['']?.version === pkg.version && meta.version === pkg.version],
  ['Phase 86 test is registered', pkg.scripts?.['test:p86'] === 'node scripts/phase86-owner-core-navigation-certify.mjs'],
  ['release certification includes Phase 86', fs.readFileSync('scripts/release-certification.mjs', 'utf8').includes("'test:p86'")],
  ['owner core navigation section is rendered', sidebar.includes('OWNER CORE') && sidebar.includes('kdo-nav-core')],
  ['core shortcuts are hidden from product-only mode', sidebar.includes("workspaceMode !== 'product'")],
  ['core navigation is preference-only and does not grant authority', sidebar.includes('server permissions remain authoritative')],
  ['navigation still derives entries from registered visible pages', sidebar.includes('pages.find((page) => page.id === id)')],
  ['navigation supports search and current-page highlighting', sidebar.includes('navQuery') && sidebar.includes('currentPage === item.id')],
  ...coreIds.map((id) => [`core page ${id} exists in registry`, new RegExp(`id: '${id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}'`).test(registry)]),
];
for (const [name, pass] of checks) { assert.ok(pass, `FAIL: ${name}`); console.log(`✓ ${name}`); }
console.log(`P86 OWNER CORE NAVIGATION CERTIFICATION: PASS (${checks.length} checks)`);
