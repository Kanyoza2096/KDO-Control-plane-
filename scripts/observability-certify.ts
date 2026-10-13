import assert from 'node:assert/strict';
import { deriveSystemHealth, normalizeServiceHealth } from '../src/lib/observability';

assert.equal(normalizeServiceHealth({ status: 'failed', healthy: true }), 'unhealthy', 'explicit failure must beat a contradictory healthy flag');
assert.equal(deriveSystemHealth('healthy', { api: { status: 'healthy' }, database: { status: 'failed', healthy: true } }, { sampleAgeMs: 1_000 }), 'degraded', 'one failed dependency must override an overall healthy flag');
assert.equal(deriveSystemHealth('healthy', {}, { sampleAgeMs: 1_000 }), 'unknown', 'missing service inventory must not appear healthy');
assert.equal(deriveSystemHealth('healthy', { api: true }, { sampleAgeMs: 60_000 }), 'stale', 'old samples must be marked stale');
assert.equal(deriveSystemHealth('healthy', { api: true }, { sampleAgeMs: 1_000, refreshFailed: true }), 'unknown', 'failed refresh must fail closed');
assert.equal(deriveSystemHealth('critical', { api: true }, { sampleAgeMs: 1_000 }), 'critical', 'explicit critical status must be preserved');
assert.equal(deriveSystemHealth('unknown', { api: true, database: true }, { sampleAgeMs: 1_000 }), 'healthy', 'complete fresh healthy inventory may establish healthy state');
console.log('Observability health certification: 7 checks passed');
