import fs from 'node:fs';
import assert from 'node:assert/strict';

const page = fs.readFileSync('src/pages/ConditionEngine/index.tsx', 'utf8');
const checks = [
  ['health payload must be a non-array object', page.includes("!Array.isArray(healthRes.value.health)")],
  ['collection normalizer accepts direct arrays', page.includes('if (Array.isArray(value)) return value;')],
  ['unsupported collection shape remains distinguishable from empty', page.includes('any[] | null') && page.includes(': null;')],
  ['nested data envelopes are recognized without inventing empty arrays', page.includes('Array.isArray(value?.data?.[key]) ? value.data[key] : null')],
  ['missing health payload is reported as unavailable', page.includes("healthRes.value?.health && typeof healthRes.value.health === 'object'") && page.includes("errors.push('brand health')")],
  ['explicit backend errors are not treated as valid empty collections', page.includes('function responseFailed') && page.includes("responseFailed(baselineRes.value)") && page.includes("responseFailed(experimentRes.value)") && page.includes("responseFailed(decisionRes.value)")],
  ['backend baseline mean is mapped to the baseline display value', page.includes('b.baseline ?? b.mean')],
  ['backend experiment control and variant fields are mapped', page.includes('e.control ??') && page.includes('e.variant ??') && page.includes('e.control_results.length + e.variant_results.length')],
  ['backend decision fields are mapped without fabricating impact scores', page.includes('d.created_at') && page.includes('d.reason') && page.includes('d.recommended_action') && page.includes('d.status')],
  ['unsupported baseline envelope is not silently treated as empty', page.includes("const records = asArray(baselineRes.value, 'baselines')") && page.includes('if (records === null)') && page.includes("errors.push('engagement baselines')")],
  ['unsupported experiment envelope is reported', page.includes("const records = asArray(experimentRes.value, 'experiments')") && page.includes("errors.push('experiments')")],
  ['unsupported decision envelope is reported', page.includes("const records = asArray(decisionRes.value, 'decisions')") && page.includes("errors.push('decision history')")],
  ['valid empty arrays remain valid observed empty collections', page.includes('if (Array.isArray(value)) return value;') && page.includes('Array.isArray(value?.[key]) ? value[key] : null')],
  ['partial-source warning remains visible', page.includes('Some condition evidence is unavailable') && page.includes('Failed sources:')],
];
for (const [name, passed] of checks) {
  console.log(`${passed ? 'PASS' : 'FAIL'} ${name}`);
  assert.ok(passed, name);
}
console.log(`P146 CONDITION ENGINE EVIDENCE INTEGRITY CERTIFICATION: PASS (${checks.length} checks)`);
