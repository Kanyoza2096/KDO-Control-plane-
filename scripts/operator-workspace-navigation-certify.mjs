#!/usr/bin/env node
/**
 * Phase 1 — seven-workspace operator navigation certification.
 * Checks that every canonical route remains discoverable exactly once and
 * that the global diagnostics disclosure preserves its source components.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { PAGE_REGISTRY } from '../src/pages/registry.tsx';
import {
  OPERATOR_WORKSPACES,
  getOperatorWorkspaceId,
  getOperatorWorkspaceSections,
} from '../src/lib/operatorWorkspaces.ts';

const root = process.cwd();
const read = (path) => readFileSync(resolve(root, path), 'utf8');
const failures = [];
const check = (condition, message) => { if (!condition) failures.push(message); };

const expectedIds = [
  'overview',
  'engineering',
  'agents',
  'services',
  'incidents',
  'governance',
  'administration',
];
check(
  JSON.stringify(OPERATOR_WORKSPACES.map((workspace) => workspace.id)) === JSON.stringify(expectedIds),
  'operator navigation must expose the seven workspaces in the agreed order',
);

const allAssignedIds = OPERATOR_WORKSPACES.flatMap((workspace) => workspace.pageIds);
const duplicateAssignments = allAssignedIds.filter((id, index) => allAssignedIds.indexOf(id) !== index);
check(duplicateAssignments.length === 0, `duplicate workspace assignment(s): ${duplicateAssignments.join(', ')}`);

const canonicalRoutes = PAGE_REGISTRY.filter((page) => !page.legacy);
const canonicalIds = new Set(canonicalRoutes.map((page) => page.id));
for (const page of canonicalRoutes) {
  check(
    getOperatorWorkspaceId(page.id) !== null,
    `canonical route ${page.id} is missing from the seven-workspace navigation`,
  );
}
for (const pageId of new Set(allAssignedIds)) {
  check(canonicalIds.has(pageId), `workspace contains unknown or legacy route ${pageId}`);
}
for (const page of PAGE_REGISTRY.filter((entry) => entry.legacy)) {
  check(
    getOperatorWorkspaceId(page.id) === null,
    `legacy route ${page.id} must remain a compatibility destination, not a primary nav item`,
  );
}

const routeCounts = Object.fromEntries(
  OPERATOR_WORKSPACES.map((workspace) => [
    workspace.id,
    workspace.pageIds.filter((id) => canonicalIds.has(id)).length,
  ]),
);
check(
  allAssignedIds.length === canonicalRoutes.length,
  `workspace map has ${allAssignedIds.length} assignments for ${canonicalRoutes.length} canonical routes`,
);

const visiblePages = canonicalRoutes.filter((page) => page.tier !== 'experimental');
const projected = getOperatorWorkspaceSections(visiblePages);
const projectedIds = projected.flatMap((workspace) => workspace.items.map((page) => page.id));
check(
  new Set(projectedIds).size === projectedIds.length,
  'projected navigation must not render a route more than once',
);
check(
  projectedIds.length === visiblePages.length,
  `projected navigation exposes ${projectedIds.length} of ${visiblePages.length} non-experimental canonical routes`,
);

const sidebar = read('src/components/layout/Sidebar.tsx');
check(sidebar.includes('getOperatorWorkspaceSections'), 'Sidebar must use the canonical seven-workspace registry');
check(sidebar.includes('getOperatorWorkspaceId'), 'active route must expand its owning operator workspace');
check(sidebar.includes('kdo-nav-workspace-head'), 'Sidebar must render the new operator workspace groups');
check(!sidebar.includes('OWNER CORE'), 'duplicate Owner Core navigation block must be removed');

const app = read('src/App.tsx');
const diagnosticsStart = app.indexOf('<details className="kdo-global-diagnostics">');
const diagnosticsEnd = app.indexOf('</details>', diagnosticsStart);
check(diagnosticsStart >= 0 && diagnosticsEnd > diagnosticsStart, 'global diagnostics must use one expandable disclosure');
const diagnosticsBlock = diagnosticsStart >= 0 && diagnosticsEnd > diagnosticsStart
  ? app.slice(diagnosticsStart, diagnosticsEnd)
  : '';
for (const component of ['<SyncHealthStrip />', '<SystemPulse />']) {
  check(diagnosticsBlock.includes(component), `global diagnostics disclosure must preserve ${component}`);
}
check(app.indexOf('<AuthorityStateBar />') > diagnosticsEnd, 'command authority, workspace and scope state must remain visible outside the diagnostics disclosure');
check(app.includes('<CommandAuthorityStatus />'), 'last governed-command status must remain visible outside the disclosure');

const engineering = read('src/pages/SoftwareEngineering/index.tsx');
check(
  engineering.includes('xl:grid-cols-[minmax(230px,.72fr)_minmax(0,1.75fr)_minmax(260px,.83fr)]'),
  'Engineering Workbench must use the three-region queue, work area, and inspector layout',
);
check(engineering.includes('aria-label="Engineering work area"'), 'Engineering Workbench must expose a named central work area');
check(engineering.includes('eyebrow="PERSISTED WORK"'), 'Engineering queue must be identified as persisted work');
check(engineering.includes('eyebrow="EVIDENCE INSPECTOR"'), 'Engineering inspector must expose selected-task evidence');
check(engineering.includes('repositoryBindingReady ? \'available\' : \'not exposed\''), 'Inspector must preserve explicit repository gateway readiness truth');
check(engineering.includes('Review required') && engineering.includes('Advanced / Governance'), 'Inspector must distinguish pending review from governed approval controls');
check(engineering.includes('No execution admission is implied.'), 'Inspector must not imply execution while repository binding is blocked');

const shellCss = read('src/styles/kdo-shell.css');
for (const selector of [
  '.kdo-nav-workspace-head',
  '.kdo-global-diagnostics',
  '.kdo-global-diagnostics__content',
  '@media (max-width: 767px)',
  '@media (prefers-reduced-motion: reduce)',
]) {
  check(shellCss.includes(selector), `shell styles missing ${selector}`);
}

if (failures.length) {
  console.error('Operator workspace navigation certification FAILED');
  for (const failure of failures) console.error(` - ${failure}`);
  process.exitCode = 1;
} else {
  console.log('Operator workspace navigation certification PASSED');
  console.log(`Canonical routes: ${canonicalRoutes.length}; legacy routes preserved: ${PAGE_REGISTRY.length - canonicalRoutes.length}`);
  console.log(`Workspace distribution: ${JSON.stringify(routeCounts)}`);
  console.log(`Visible non-experimental routes projected: ${projectedIds.length}`);
}
