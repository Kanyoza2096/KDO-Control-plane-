#!/usr/bin/env node
/**
 * Phase 160 — shell route-truth certification.
 * Verifies that every registered route receives a deterministic data posture,
 * that the shell renders the truth bar, and that the new token layer is wired.
 */
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { PAGE_REGISTRY, PAGE_BY_ID, PAGE_ALIASES, resolvePageId } from '../src/pages/registry.tsx';
import { getPageContractAlignment, PAGE_CONTRACT_ALIGNMENT } from '../src/lib/pageContractAlignment.ts';
import { getRouteTruth } from '../src/lib/routeTruth.ts';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { RouteTruthBar } from '../src/components/system/RouteTruthBar.tsx';

const ROOT = resolve(dirname(new URL(import.meta.url).pathname), '..');
const failures = [];
const check = (condition, message) => { if (!condition) failures.push(message); };
const read = (path) => readFileSync(resolve(ROOT, path), 'utf8');

const stateFor = (status) => ({
  authoritative: 'AUTHORITATIVE',
  'backend-bound': 'BACKEND_BOUND',
  'legacy-mutation': 'LEGACY_MUTATION',
  'local-tool': 'LOCAL_TOOL',
  unbound: 'UNBOUND',
}[status]);

for (const page of PAGE_REGISTRY) {
  const canonical = resolvePageId(page.id);
  const truth = getRouteTruth(page.id);
  check(truth.pageId === canonical, `route truth resolved ${page.id} to ${truth.pageId}, expected ${canonical}`);
  check(truth.label === PAGE_BY_ID[canonical].label, `route truth label mismatch for ${page.id}`);
  check(truth.level === PAGE_BY_ID[canonical].level, `route truth level mismatch for ${page.id}`);
  const expectedStatus = Object.prototype.hasOwnProperty.call(PAGE_CONTRACT_ALIGNMENT, canonical) ? getPageContractAlignment(canonical).status : PAGE_BY_ID[canonical].contractStatus;
  check(truth.state === stateFor(expectedStatus), `route truth state mismatch for ${page.id}`);
  check(typeof truth.disclosure === 'string' && truth.disclosure.length > 20, `route truth disclosure missing for ${page.id}`);
}

for (const [alias, target] of Object.entries(PAGE_ALIASES)) {
  const truth = getRouteTruth(alias);
  check(truth.pageId === target, `alias ${alias} produced ${truth.pageId}, expected ${target}`);
  check(truth.label === PAGE_BY_ID[target].label, `alias ${alias} did not use canonical label`);
}

const unknown = getRouteTruth('__not_a_registered_route__');
check(unknown.state === 'UNKNOWN', 'unknown route must not be upgraded to a known posture');
check(unknown.dataSources.length === 0 && unknown.actions.length === 0, 'unknown route must not invent sources or actions');

const dashboardMarkup = renderToStaticMarkup(createElement(RouteTruthBar, { pageId: 'dashboard' }));
check(dashboardMarkup.includes('AUTHORITATIVE AGGREGATE'), 'dashboard truth bar must show the authoritative aggregate posture');
check(dashboardMarkup.includes('Mission Control'), 'dashboard truth bar must show the registered label');
const unboundMarkup = renderToStaticMarkup(createElement(RouteTruthBar, { pageId: 'customer-organization' }));
check(unboundMarkup.includes('NO ALIGNED CONTRACT'), 'unbound routes must be labelled, not presented as live');
const unknownMarkup = renderToStaticMarkup(createElement(RouteTruthBar, { pageId: '__unknown__' }));
check(unknownMarkup.includes('UNKNOWN ROUTE'), 'unknown routes must render an explicit unknown posture');

const app = read('src/App.tsx');
check(app.includes("import { RouteTruthBar }"), 'App must import RouteTruthBar');
check(app.includes('<RouteTruthBar pageId={pageId} />'), 'App must render RouteTruthBar for the active route');

const indexCss = read('src/index.css');
check(indexCss.includes('./styles/kdo-tokens.css'), 'kdo-tokens.css must be imported');
check(indexCss.includes('./styles/route-truth.css'), 'route-truth.css must be imported');
check(indexCss.includes('./styles/kdo-shell.css'), 'kdo-shell.css must be imported');

const sidebar = read('src/components/layout/Sidebar.tsx');
check(sidebar.includes('ContractDot'), 'Sidebar must expose per-route contract posture');
const operatorWorkspaceIds = ['overview', 'engineering', 'agents', 'services', 'incidents', 'governance', 'administration'];
check(
  operatorWorkspaceIds.every((id) => sidebar.includes(`${id}: false`)),
  'Seven operator workspace sections must start collapsed',
);

// Regression D1 — the active workspace must stay discoverable without reopening every section.
check(
  sidebar.includes('getOperatorWorkspaceId') && sidebar.includes('activeWorkspace'),
  'Sidebar must detect the active operator workspace for expansion',
);
check(sidebar.includes('setExpanded'), 'Sidebar must be able to expand the active section');
check(sidebar.includes('aria-expanded'), 'Sidebar section controls must expose aria-expanded');
check(sidebar.includes('mobileNavOpen'), 'Sidebar must keep the mobile navigation state');
check(read('src/styles/kdo-shell.css').includes('@media (max-width: 767px)'), 'shell CSS must retain a mobile breakpoint');

// Regression D2 — the truth bar must not render on auth/onboarding surfaces.
const authGateIndex = app.indexOf('if (!isAuthenticated)');
const truthBarIndex = app.indexOf('<RouteTruthBar pageId={pageId} />');
check(authGateIndex >= 0 && truthBarIndex > authGateIndex, 'RouteTruthBar must render only after the authenticated shell gate');
const truthBarSource = read('src/components/system/RouteTruthBar.tsx');
check(truthBarSource.includes('aria-expanded'), 'truth bar toggle must expose aria-expanded');
check(truthBarSource.includes('aria-controls'), 'truth bar toggle must expose aria-controls');
check(truthBarSource.includes('does not probe the gateway'), 'truth bar must not imply runtime probing');

const settings = read('src/pages/Settings/index.tsx');
check(!settings.includes('clusterName'), 'Settings must not declare dead cluster state');
check(!settings.includes('rateLimitPerSec'), 'Settings must not declare dead rate-limit state');

for (const path of ['src/components/system/RouteTruthBar.tsx', 'src/lib/routeTruth.ts', 'src/styles/route-truth.css', 'src/styles/kdo-tokens.css', 'src/styles/kdo-shell.css']) {
  const source = read(path).toLowerCase();
  check(!source.includes('violet') && !source.includes('purple') && !source.includes('fuchsia'), `${path} must use the KDO cyan/amber/grey identity, not generic purple`);
}


if (failures.length) {
  console.error(`FAIL phase160 shell truth certification (${failures.length} failure(s))`);
  for (const failure of failures) console.error(` - ${failure}`);
  process.exit(1);
}

console.log(`PASS phase160 shell truth certification: ${PAGE_REGISTRY.length} routes, ${Object.keys(PAGE_ALIASES).length} aliases, truth bar wired`);
