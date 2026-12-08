#!/usr/bin/env node
/**
 * Phase 159 — route inventory and contract-summary certification.
 * Proves the registry, aliases, alignment metadata and generated inventory
 * agree. It does not claim any backend route is live.
 */
import { readFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { PAGE_REGISTRY, PAGE_BY_ID, PAGE_ALIASES, resolvePageId } from '../src/pages/registry.tsx';
import { PAGE_CONTRACT_ALIGNMENT, getPageContractSummary } from '../src/lib/pageContractAlignment.ts';

const ROOT = resolve(dirname(new URL(import.meta.url).pathname), '..');
const failures = [];
const check = (condition, message) => { if (!condition) failures.push(message); };

check(PAGE_REGISTRY.length >= 100, `expected at least 100 registered routes, found ${PAGE_REGISTRY.length}`);
check(new Set(PAGE_REGISTRY.map((page) => page.id)).size === PAGE_REGISTRY.length, 'page registry contains duplicate ids');

for (const page of PAGE_REGISTRY) {
  check(Boolean(page.label?.trim()), `route ${page.id} has no label`);
  check(Boolean(page.component), `route ${page.id} has no component`);
  check(['critical', 'secondary', 'experimental'].includes(page.tier), `route ${page.id} has an unknown tier`);
  check(['command', 'intelligence', 'organism', 'operations', 'governance'].includes(page.level), `route ${page.id} has an unknown level`);
}

for (const [alias, target] of Object.entries(PAGE_ALIASES)) {
  check(Boolean(PAGE_BY_ID[target]), `alias ${alias} points at missing route ${target}`);
  check(resolvePageId(alias) === target, `resolvePageId(${alias}) did not resolve to ${target}`);
}

for (const id of Object.keys(PAGE_CONTRACT_ALIGNMENT)) {
  check(Boolean(PAGE_BY_ID[id]), `alignment metadata references unregistered route ${id}`);
}

const summary = getPageContractSummary();
for (const [status, count] of Object.entries(summary)) {
  check(Number.isFinite(count) && count >= 0, `contract summary ${status} is not a finite count: ${count}`);
}
const summaryTotal = Object.values(summary).reduce((total, count) => total + count, 0);
check(summaryTotal === Object.keys(PAGE_CONTRACT_ALIGNMENT).length, `contract summary total ${summaryTotal} does not match ${Object.keys(PAGE_CONTRACT_ALIGNMENT).length} alignment records`);
check(summary['local-tool'] > 0, 'local-tool alignment count must be explicit and greater than zero');

const inventoryPath = resolve(ROOT, 'audit/route-inventory.json');
check(existsSync(inventoryPath), 'generated audit/route-inventory.json is missing; run scripts/forensic-route-inventory.mjs');
if (existsSync(inventoryPath)) {
  const inventory = JSON.parse(readFileSync(inventoryPath, 'utf8'));
  check(inventory.routes.length === PAGE_REGISTRY.length, `inventory has ${inventory.routes.length} routes but registry has ${PAGE_REGISTRY.length}`);
  const allowed = new Set(['REAL', 'PARTIAL', 'STUB', 'DUPLICATE', 'UNAVAILABLE']);
  for (const route of inventory.routes) {
    check(Boolean(PAGE_BY_ID[route.id]), `inventory contains unregistered route ${route.id}`);
    check(allowed.has(route.classification), `inventory route ${route.id} has unknown classification ${route.classification}`);
    check(route.file !== null, `inventory route ${route.id} did not resolve to a page file`);
    if (route.file) check(existsSync(resolve(ROOT, route.file)), `inventory route ${route.id} points at missing file ${route.file}`);
  }
  check(inventory.totals.routes === PAGE_REGISTRY.length, 'inventory totals.routes disagrees with the route list');
}

if (failures.length) {
  console.error(`FAIL phase159 route inventory certification (${failures.length} failure(s))`);
  for (const failure of failures) console.error(` - ${failure}`);
  process.exit(1);
}

console.log(`PASS phase159 route inventory certification: ${PAGE_REGISTRY.length} routes, ${Object.keys(PAGE_ALIASES).length} aliases, ${Object.keys(PAGE_CONTRACT_ALIGNMENT).length} aligned contracts, ${summaryTotal} summary records`);
console.log(JSON.stringify(summary));
