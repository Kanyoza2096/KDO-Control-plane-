import assert from 'node:assert/strict';
import { detectTruthConflict } from '../src/lib/truthConflict.ts';
import { buildTruthProvenance, provenanceIsUsable } from '../src/lib/truthProvenance.ts';

const now = Date.now();

// Different endpoint status vocabularies are not comparable truth claims.
const falseConflict = detectTruthConflict('system-state', [
  { source: 'situation', semanticKey: 'situation.lifecycle', value: 'LIVE', observedAt: now, authority: 'kdo.backend.command_center' },
  { source: 'health', semanticKey: 'health.aggregate', value: 'DEGRADED', observedAt: now, authority: 'kdo.backend.health_checker' },
], 60_000, now);
assert.equal(falseConflict.severity, 'NONE');

// Even matching semantic keys cannot conflict without trusted source identity.
const untrusted = detectTruthConflict('system-state', [
  { source: 'one', semanticKey: 'system-state', value: 'LIVE', observedAt: now },
  { source: 'two', semanticKey: 'system-state', value: 'DEGRADED', observedAt: now },
], 60_000, now);
assert.equal(untrusted.severity, 'NONE');

// Two fresh, authoritative claims about the same semantic fact do conflict.
const genuineConflict = detectTruthConflict('system-state', [
  { source: 'one', semanticKey: 'system-state', value: 'LIVE', observedAt: now, authority: 'kdo.backend.health_checker' },
  { source: 'two', semanticKey: 'system-state', value: 'DEGRADED', observedAt: now, authority: 'kdo.backend.runtime' },
], 60_000, now);
assert.equal(genuineConflict.severity, 'WARNING');
assert.deepEqual(genuineConflict.values.sort(), ['DEGRADED', 'LIVE']);

// Backend-issued derived evidence is traceable and usable for projection certification.
const raw = {
  evidenceProvenance: {
    schema: 'KDOEvidenceProvenance/v1',
    source: 'kdo.command_center.read_model',
    authority: 'kdo.backend.command_center',
    dataClass: 'DERIVED',
    observedAt: new Date(now).toISOString(),
    evidenceFingerprint: `sha256:${'a'.repeat(64)}`,
  },
};
const provenance = buildTruthProvenance('readModel', raw, now);
assert.equal(provenance.dataClass, 'DERIVED');
assert.equal(provenance.authority, 'kdo.backend.command_center');
assert.equal(provenanceIsUsable(provenance), true);

// generatedAt alone must never be promoted to observedAt or source authority.
const legacy = buildTruthProvenance('readModel', { generatedAt: new Date(now).toISOString(), authority: { readOnly: true } }, now);
assert.equal(legacy.authority, 'UNKNOWN');
assert.equal(legacy.observedAt, null);
assert.equal(provenanceIsUsable(legacy), false);

console.log('P127 Command Center truth provenance certification passed');
