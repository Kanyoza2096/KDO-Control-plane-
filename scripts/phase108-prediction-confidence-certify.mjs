import fs from 'node:fs';
import assert from 'node:assert/strict';
const card=fs.readFileSync('src/pages/Predictions/ConfidenceRadarCard.tsx','utf8');
const page=fs.readFileSync('src/pages/Predictions/index.tsx','utf8');
assert.ok(card.includes("p.confidence != null ? `${p.confidence}%` : '—'"),'missing confidence must display unavailable');
assert.ok(card.includes('Confidence telemetry unavailable'),'missing confidence must be explicitly disclosed');
assert.ok(card.includes('p.confidence != null ? (') && !card.includes('p.confidence != null ? Math.min(100, Math.max(0, p.confidence)) : 0'),'missing confidence must not render as a zero-width confidence score');
assert.ok(page.includes('predictedReach: null as number | null'),'confidence-only payload must not invent reach');
console.log('P108 PREDICTION CONFIDENCE CERTIFICATION: PASS (4 checks)');
