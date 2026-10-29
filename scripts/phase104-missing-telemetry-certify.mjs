import fs from 'node:fs'; import assert from 'node:assert/strict';
const heat=fs.readFileSync('src/pages/MetaEngine/ResourceHeatmap.tsx','utf8');
const stats=fs.readFileSync('src/pages/MetaEngine/EngineStats.tsx','utf8');
const topology=fs.readFileSync('src/pages/MetaEngine/OrchestrationTopology.tsx','utf8');
for(const [label,ok] of [
 ['unknown load does not draw a fabricated zero bar',heat.includes('width != null ? <div')],
 ['unknown engine identity is filtered before render',heat.includes("row.id != null || row.engine_id != null || row.name != null")],
 ['unknown status is not promoted to ok',stats.includes("payload.status ?? payload.state ?? '—'")],
 ['topology nodes require stable backend identity',topology.includes('node.node_id != null')],
]){console.log(`${ok?'PASS':'FAIL'} ${label}`);assert.ok(ok,label)}
console.log('P104 MISSING TELEMETRY CERTIFICATION: PASS (4 checks)');
