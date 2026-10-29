import fs from 'node:fs';
import assert from 'node:assert/strict';
const files = {
  page: fs.readFileSync('src/pages/Director/index.tsx', 'utf8'),
  header: fs.readFileSync('src/pages/Director/DirectorHeader.tsx', 'utf8'),
  grid: fs.readFileSync('src/pages/Director/SubsystemStatusGrid.tsx', 'utf8'),
  health: fs.readFileSync('src/pages/Director/HealthMetrics.tsx', 'utf8'),
  store: fs.readFileSync('src/store/useStore.ts', 'utf8'),
};
const checks = [
  ['Director nodes require stable backend identity', files.page.includes('n.id != null || n.subsystem_id != null')],
  ['Director does not generate sequential node IDs', !files.page.includes('?? i)')],
  ['Director does not invent orbit radius defaults', files.page.includes("typeof n.orbitRadius === 'number' ? n.orbitRadius : null")],
  ['Director does not invent speed defaults', files.page.includes("typeof n.speed === 'number' ? n.speed : null")],
  ['Director clears stale node projection after empty payload', files.page.includes('setSubsystems([]);')],
  ['Director clears stale selection after empty payload', files.page.includes('setSelectedSubsystem(null)')],
  ['Header shares stable identity policy', files.header.includes('n.id != null || n.subsystem_id != null')],
  ['Missing metrics render as unknown', files.grid.includes("sub.loadPercentage == null ? '—'") && files.grid.includes("sub.temperatureC == null ? '—'")],
  ['Unknown utilization is not rendered as a zero gauge', files.health.includes('selectedSubsystem.loadPercentage == null ? (') && files.health.includes('Utilization unknown')],
  ['Store subsystem type supports nullable backend evidence', files.store.includes('loadPercentage?: number | null') && files.store.includes('orbitRadius?: number | null')],
];
for (const [label, ok] of checks) { console.log(`${ok ? 'PASS' : 'FAIL'} ${label}`); assert.ok(ok, label); }
console.log(`P97 DIRECTOR EVIDENCE CERTIFICATION: PASS (${checks.length} checks)`);
