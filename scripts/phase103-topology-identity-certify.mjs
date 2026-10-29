import fs from 'node:fs'; import assert from 'node:assert/strict';
const files={
 'src/pages/MetaEngine/ResourceHeatmap.tsx':['row.id != null','load telemetry unavailable'],
 'src/pages/MetaEngine/BottleneckDetection.tsx':['row.diagnosis_id != null','row.id ?? row.diagnosis_id ?? title'],
 'src/pages/MetaEngine/OrchestrationTopology.tsx':['node.node_id != null','node.id ?? node.node_id ?? node.name ?? node.engine'],
};
for (const [file,needles] of Object.entries(files)) { const s=fs.readFileSync(file,'utf8'); for(const n of needles){const ok=s.includes(n);console.log(`${ok?'PASS':'FAIL'} ${file}: ${n}`);assert.ok(ok,`${file}: ${n}`)} }
console.log('P103 TOPOLOGY IDENTITY CERTIFICATION: PASS (6 checks)');
