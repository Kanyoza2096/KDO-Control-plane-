#!/usr/bin/env node
/**
 * Phase 163 — organism readiness certification.
 * Verifies that readiness is derived only from explicit backend fields and that
 * configuration, counts or absence are never promoted to healthy/running.
 */
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { deriveReadiness, readinessTone } from '../src/lib/organismReadiness.ts';
import { PAGE_BY_ID, resolvePageId } from '../src/pages/registry.tsx';
import { getPageContractAlignment } from '../src/lib/pageContractAlignment.ts';

const ROOT = resolve(dirname(new URL(import.meta.url).pathname), '..');
const failures = [];
const check = (condition, message) => { if (!condition) failures.push(message); };
const read = (path) => readFileSync(resolve(ROOT, path), 'utf8');

const healthy = deriveReadiness({ status: 'healthy', active_tasks: 3, observedAt: '2026-12-08T00:00:00.000Z' });
check(healthy.state === 'READY', `healthy status produced ${healthy.state}`);
check(healthy.activity.length === 1 && healthy.activity[0].value === 3, 'reported numeric activity must be preserved');
check(healthy.observedAt === '2026-12-08T00:00:00.000Z', 'observedAt must be preserved');

check(deriveReadiness({ status: 'running', queue_depth: 4 }).state === 'RUNNING', 'running status must map to RUNNING');
check(deriveReadiness({ status: 'degraded' }).state === 'DEGRADED', 'degraded status must map to DEGRADED');
check(deriveReadiness({ status: 'failed' }).state === 'FAILED', 'failed status must map to FAILED');
check(deriveReadiness({ disabled: true }).state === 'DISABLED', 'disabled=true must map to DISABLED');
check(deriveReadiness({ status: 'configured' }).state === 'CONFIGURED', 'configured status must map to CONFIGURED');
check(deriveReadiness({ status: 'paused' }).state === 'DISABLED', 'paused status must map to DISABLED');
check(deriveReadiness({ status: 'unknown-value' }).state === 'UNKNOWN', 'unrecognized status must stay UNKNOWN');
check(deriveReadiness({ enabled: true }).state === 'CONFIGURED', 'enabled=true without readiness must stay CONFIGURED');
check(deriveReadiness({ enabled: true }).reason.includes('Configuration is not readiness'), 'enabled=true must explain that configuration is not readiness');
check(deriveReadiness({ active_tasks: 7 }).state === 'UNKNOWN', 'counts without readiness must stay UNKNOWN');
check(deriveReadiness({}).state === 'UNKNOWN', 'empty payload must stay UNKNOWN');
check(deriveReadiness(null).state === 'UNKNOWN', 'missing payload must stay UNKNOWN');
check(deriveReadiness({ ok: false, error: 'boom' }).state === 'FAILED', 'explicit ok=false must map to FAILED');
check(deriveReadiness({ status: 'healthy', active_tasks: '3' }).activity.length === 0, 'string counts must not be presented as numeric activity');
check(deriveReadiness([]).state === 'UNKNOWN', 'empty collection must stay UNKNOWN');
check(deriveReadiness([{ id: 1 }, { id: 2 }]).activity[0]?.value === 2, 'collection size may be reported as activity without implying health');
check(deriveReadiness({ status: 'healthy', profiles: [{}, {}] }).activity.some((item) => item.label === 'profiles' && item.value === 2), 'observed collection sizes must be reported');

check(readinessTone('READY').includes('emerald'), 'READY must use a positive tone');
check(readinessTone('FAILED').includes('rose'), 'FAILED must use a danger tone');
check(readinessTone('UNKNOWN').includes('slate'), 'UNKNOWN must use a neutral tone');

const page = read('src/pages/OrganismIntelligence/index.tsx');
for (const label of ['Director', 'AI Brain', 'OODA', 'Content Engine', 'Meta Engine', 'Condition Engine', 'Guardian', 'Council', 'Swarm Runtime', 'Specialist Agents', 'Connected Tools']) {
  check(page.includes(label), `organism card missing: ${label}`);
}
check(page.includes('Promise.allSettled'), 'organism page must isolate per-source failures');
check(page.includes('deriveReadiness'), 'organism page must use the shared readiness derivation');
check(!page.includes('Math.random'), 'organism page must not fabricate readiness');
check(!page.includes('fetch('), 'organism page must not bypass the API client');
check(!page.includes("state: 'READY'"), 'organism page must not hardcode READY');
check(page.includes('Configuration is not readiness'), 'organism page must disclose the readiness rule');

check(Boolean(PAGE_BY_ID['organism-intelligence']), 'organism-intelligence must be registered');
check(resolvePageId('organismintel') === 'organism-intelligence', 'organismintel alias must resolve');
check(resolvePageId('readiness') === 'organism-intelligence', 'readiness alias must resolve');
check(getPageContractAlignment('organism-intelligence').status === 'backend-bound', 'organism-intelligence must have a conservative contract posture');

if (failures.length) {
  console.error(`FAIL phase163 organism readiness certification (${failures.length} failure(s))`);
  for (const failure of failures) console.error(` - ${failure}`);
  process.exit(1);
}
console.log('PASS phase163 organism readiness certification: explicit state mapping, configuration-not-readiness, per-source isolation and route wiring verified');
