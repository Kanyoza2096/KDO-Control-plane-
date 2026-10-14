import fs from 'node:fs'; import path from 'node:path';
const root=path.resolve(new URL('..',import.meta.url).pathname);
const required=[
 'P60_MASTER_ARCHITECTURE.md','P61_RELEASE_NOTES.md','P62_SURFACE_AUTHORITY_ENFORCEMENT.md','P63_CLAIM_PROVENANCE.md','P64_EVIDENCE_LINEAGE.md','P65_TRUTH_ASSEMBLY.md','P66_TRUTH_DECISION_READINESS.md','P67_DECISION_CONTEXT.md','P68_GOVERNANCE_HANDOFF.md','P69_GOVERNANCE_OUTCOME.md',
 'P70_CONTROL_PLANE_CONVERGENCE.md','P71_DATA_INTEGRITY_AUDIT.md','P71_DATA_INTEGRITY_AUDIT.json','P72_MOBILE_FIRST_ENTERPRISE_UX.md','P73_UNIFIED_OPERATOR_EXPERIENCE.md','P74_OPERATIONAL_COMMAND_SURFACE.md','P75_ENTERPRISE_RELEASE_GATE.md',
 'src/contracts/controlPlaneConvergence.ts','src/contracts/unifiedOperatorContext.ts','src/contracts/operationalCommandSurface.ts','src/pages/ControlPlaneConvergence/index.tsx','src/pages/OperationalCommandSurface/index.tsx','src/styles/mobile-convergence.css','scripts/p70-control-plane-convergence-certify.mjs','scripts/p71-data-integrity-audit.mjs','scripts/p72-mobile-first-certify.mjs','scripts/p73-unified-operator-certify.mjs','scripts/p74-operational-command-surface-certify.mjs'];
const missing=required.filter(x=>!fs.existsSync(path.join(root,x))); if(missing.length) throw new Error('missing: '+missing.join(', '));
const reg=fs.readFileSync(path.join(root,'src/pages/registry.tsx'),'utf8'); for(const id of ['control-plane-convergence','operational-command-surface']) if(!reg.includes(`id: '${id}'`)) throw new Error(`registry missing ${id}`);
const css=fs.readFileSync(path.join(root,'src/styles/mobile-convergence.css'),'utf8'); for(const token of ['height: auto !important','overflow: visible !important','position: relative !important']) if(!css.includes(token)) throw new Error(`mobile gate missing ${token}`);
const report=JSON.parse(fs.readFileSync(path.join(root,'P71_DATA_INTEGRITY_AUDIT.json'),'utf8')); if(report.fileCount<200) throw new Error('P71 audit unexpectedly small');
if(fs.existsSync(path.join(root,'Backend'))||fs.existsSync(path.join(root,'kcpg-gateway'))) throw new Error('backend directory leaked into Command Center archive');
console.log('P75 ENTERPRISE COMMAND CENTER RELEASE GATE: PASS');
console.log('10/10 gate domains structurally certified');
console.log(`P71 audit scope: ${report.fileCount} source files`);
console.log('Runtime build remains dependency/runtime evidence, not claimed by this static gate.');
