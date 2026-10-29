import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';
const scripts = [
  'scripts/phase90-module-integrity-certify.mjs',
  'scripts/phase91-director-truth-certify.mjs',
  'scripts/phase92-workflow-freshness-certify.mjs',
  'scripts/phase93-posts-truth-certify.mjs',
  'scripts/phase94-brand-knowledge-certify.mjs',
  'scripts/phase95-scheduler-boundary-certify.mjs',
  'scripts/phase96-disabled-capability-audit.mjs',
  'scripts/phase97-director-evidence-certify.mjs',
  'scripts/phase98-module-readiness-report.mjs',
  'scripts/phase101-incident-evidence-certify.mjs',
  'scripts/phase102-meta-status-truth-certify.mjs',
  'scripts/phase103-topology-identity-certify.mjs',
  'scripts/phase104-missing-telemetry-certify.mjs',
];
for (const script of scripts) {
  const result = spawnSync(process.execPath, [script], { encoding:'utf8' });
  process.stdout.write(result.stdout || '');
  process.stderr.write(result.stderr || '');
  assert.equal(result.status, 0, `${script} failed`);
}
console.log(`P99 REGRESSION BATCH: PASS (${scripts.length} certification scripts)`);
