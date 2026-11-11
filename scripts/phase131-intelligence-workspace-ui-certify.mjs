import fs from 'node:fs';
import assert from 'node:assert/strict';

const read = (path) => fs.readFileSync(path, 'utf8');
const pages = [
  ['src/pages/AIBrain/index.tsx', 'elite-ai-brain-page'],
  ['src/pages/AIEngine/index.tsx', 'elite-ai-engine-page'],
  ['src/pages/AIWorkforce/index.tsx', 'elite-ai-workforce-page'],
  ['src/pages/Council/index.tsx', 'elite-council-page'],
  ['src/pages/ApprovalWorkbench/index.tsx', 'elite-approval-page'],
];
for (const [path, className] of pages) {
  assert.ok(read(path).includes(className), `${path} must use the shared elite page frame`);
}
const brain = read('src/pages/AIBrain/AIBrainHeader.tsx');
assert.ok(brain.includes('BACKEND-REPORTED'), 'AI Brain status label must be evidence-neutral');
assert.ok(!brain.includes('liveDot'), 'AI Brain must not show an unconditional live indicator');
assert.ok(!brain.includes('FlashAttention-3'), 'AI Brain must not advertise an unverified runtime stack');
const engine = read('src/pages/AIEngine/AIEngineHeader.tsx');
assert.ok(engine.includes('Backend-reported model configuration'), 'AI Engine must describe backend-reported configuration');
assert.ok(!engine.includes('CUDA 12.6') && !engine.includes('TensorRT-LLM'), 'AI Engine must not hardcode unverified runtime versions');
const workforce = read('src/pages/AIWorkforce/index.tsx');
assert.ok(workforce.includes('NOT EXPOSED'), 'unobserved workforce capabilities must remain explicitly unexposed');
assert.ok(!workforce.includes('>WIRED</span>'), 'unobserved workforce capability rows must not claim wired status');
assert.ok(read('src/pages/Council/CouncilHeader.tsx').includes('elite-page-heading'), 'Council must use the shared page heading');
assert.ok(read('src/pages/ApprovalWorkbench/index.tsx').includes('DIRECTOR APPROVAL QUEUE'), 'Approval Workbench must label its actual queue source');
const css = read('src/styles/command-center-elite-visual-layer.css');
for (const className of pages.map(([, name]) => name)) assert.ok(css.includes(className), `shared visual layer missing ${className}`);
assert.ok(css.includes('prefers-reduced-motion: reduce'), 'reduced-motion support must remain present');
assert.ok(css.includes('focus-visible'), 'keyboard focus styling must remain present');
console.log('P131 PASS — intelligence/governance workspaces share the elite frame and avoid unverified live/runtime claims');
