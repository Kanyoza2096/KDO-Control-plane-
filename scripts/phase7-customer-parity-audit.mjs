import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

const registryPath = 'src/pages/registry.tsx';
const registry = fs.readFileSync(registryPath, 'utf8');
const entries = [];
const entryPattern = /\{\s*id:\s*'([^']+)'\s*,\s*(?:legacy:\s*true\s*,\s*)?label:\s*'([^']+)'\s*,\s*tier:\s*'(critical|secondary|experimental)'\s*,\s*level:\s*'(command|intelligence|organism|operations|governance)'\s*,\s*component:\s*L\(\(\)\s*=>\s*import\('\.\/([^']+)'\)/g;
for (const match of registry.matchAll(entryPattern)) {
  const [, id, label, tier, level, folder] = match;
  const lineStart = registry.slice(0, match.index).split('\n').length;
  entries.push({ id, label, tier, level, folder, line: lineStart, pageExists: fs.existsSync(path.join('src/pages', folder, 'index.tsx')) });
}
const ids = entries.map((entry) => entry.id);
const duplicates = ids.filter((id, index) => ids.indexOf(id) !== index);
const missingPages = entries.filter((entry) => !entry.pageExists);
const expectedStatusValues = ['authoritative', 'backend-bound', 'unknown', 'unavailable', 'not-connected', 'experimental'];
const dynamicContractLookups = (registry.match(/contractStatus:\s*getPageContractAlignment\(/g) ?? []).length;
const explicitContractStatuses = (registry.match(/contractStatus:\s*'(?:authoritative|backend-bound|unknown|unavailable|not-connected|experimental)'/g) ?? []).length;
const report = {
  audit: 'KDO Phase 7 Customer Feature Parity & Release Readiness Inventory',
  generatedAt: new Date().toISOString(),
  sourceOfTruth: registryPath,
  customerApplicationSourceAvailable: false,
  customerParityStatus: 'UNASSESSED — customer application source was not present in this archive',
  totals: {
    registeredPages: entries.length,
    critical: entries.filter((entry) => entry.tier === 'critical').length,
    secondary: entries.filter((entry) => entry.tier === 'secondary').length,
    experimental: entries.filter((entry) => entry.tier === 'experimental').length,
    legacy: (registry.match(/legacy:\s*true/g) ?? []).length,
    missingPageModules: missingPages.length,
    duplicateIds: duplicates.length,
    dynamicContractLookups,
    explicitContractStatuses,
  },
  findings: {
    duplicateIds: [...new Set(duplicates)],
    missingPages: missingPages.map(({ id, label, folder }) => ({ id, label, folder })),
    expectedStatusValues,
    note: 'A registered owner/operator page is not proof of customer parity, backend authority, successful runtime behavior, or release approval.',
  },
  pages: entries.map((entry) => ({ ...entry, customerParity: 'UNASSESSED', runtimeVerified: false, releaseApproved: false })),
};
fs.mkdirSync('artifacts', { recursive: true });
fs.writeFileSync('artifacts/phase7-customer-parity-inventory.json', `${JSON.stringify(report, null, 2)}\n`);
const md = [
  '# KDO Phase 7 — Customer Feature Parity & Release Readiness Inventory', '',
  `Generated: ${report.generatedAt}`, '',
  '> **Parity status: UNASSESSED.** This archive contains the owner/operator UI; a customer application source tree was not available for direct comparison. No parity, runtime, or release approval is inferred from page registration.', '',
  '## Registry inventory', '',
  `- Registered pages: ${report.totals.registeredPages}`,
  `- Critical: ${report.totals.critical}`,
  `- Secondary: ${report.totals.secondary}`,
  `- Experimental: ${report.totals.experimental}`,
  `- Legacy-marked entries: ${report.totals.legacy}`,
  `- Missing page modules: ${report.totals.missingPageModules}`,
  `- Duplicate page IDs: ${report.totals.duplicateIds}`,
  `- Dynamic contract lookups: ${report.totals.dynamicContractLookups}`,
  `- Explicit contract statuses: ${report.totals.explicitContractStatuses}`, '',
  '## Required next evidence', '',
  '1. Obtain the customer application repository or route/feature manifest.',
  '2. Map each customer workflow to an owner/operator test surface and authoritative backend contract.',
  '3. Mark parity only after functional tests cover success, validation, permission denial, failure, retry, and recovery paths.',
  '4. Verify tenant/workspace isolation and role scopes in staging.',
  '5. Keep feature implementation, certification, and customer exposure as separate lifecycle states.', '',
  '## Registered pages', '',
  '| ID | Page | Tier | Plane | Module present | Customer parity |',
  '|---|---|---|---|---:|---|',
  ...entries.map((entry) => `| \`${entry.id}\` | ${entry.label} | ${entry.tier} | ${entry.level} | ${entry.pageExists ? 'yes' : 'no'} | UNASSESSED |`), '',
  '## Certification rule', '',
  'This audit passes only when page IDs are unique and every registered lazy-loaded page module exists. It is a source-integrity gate, not a production certification.', ''
].join('\n');
fs.writeFileSync('PHASE7_CUSTOMER_PARITY_RELEASE_READINESS_2026-10-14.md', `${md}\n`);
assert.ok(entries.length >= 50, `Expected substantial registry, found ${entries.length}`);
assert.equal(duplicates.length, 0, `Duplicate IDs: ${[...new Set(duplicates)].join(', ')}`);
assert.equal(missingPages.length, 0, `Missing page modules: ${missingPages.map((entry) => entry.folder).join(', ')}`);
console.log(`PASS registry inventory: ${entries.length} page entries`);
console.log(`PASS unique IDs: ${ids.length}`);
console.log(`PASS page modules present: ${entries.length - missingPages.length}/${entries.length}`);
console.log('PASS customer parity remains explicitly UNASSESSED without customer app source');
console.log('PHASE 7 CUSTOMER PARITY INVENTORY: PASS — source integrity only; no runtime/release claim');
