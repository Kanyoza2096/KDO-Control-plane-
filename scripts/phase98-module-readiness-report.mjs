import fs from 'node:fs';
import path from 'node:path';
const roots = ['src/pages', 'src/components'];
const files = [];
function walk(dir) { for (const ent of fs.readdirSync(dir, {withFileTypes:true})) { const full=path.join(dir,ent.name); if(ent.isDirectory()) walk(full); else if(/\.(tsx|ts)$/.test(ent.name)) files.push(full); } }
for (const root of roots) if (fs.existsSync(root)) walk(root);
const hits=[];
for (const file of files) {
  const source=fs.readFileSync(file,'utf8');
  const lines=source.split(/\r?\n/);
  lines.forEach((line,i)=>{
    if(/disabled\s*(?:=\s*\{\s*true\s*\}|\b)/.test(line) || /disabled variant=/.test(line) || /contract unavailable|not implemented on this surface|remains disabled/i.test(line)) {
      hits.push({file,line:i+1,excerpt:line.trim().slice(0,240)});
    }
  });
}
const report={version:'2.64.0',generatedAt:new Date().toISOString(),scope:'Static source inventory; not a live runtime test',sourceFiles:files.length,matchedLines:hits.length,policy:'Do not blindly enable a control without a real backend contract, authorization, and verified result path. Transient busy/invalid-input guards are expected.',items:hits};
fs.writeFileSync('P98_MODULE_FUNCTION_READINESS_INVENTORY.json',JSON.stringify(report,null,2)+'\n');
fs.writeFileSync('P98_MODULE_FUNCTION_READINESS_INVENTORY.md',`# Phase 98 — Module Function Readiness Inventory\n\n- Version: 2.64.0\n- Source files scanned: ${files.length}\n- Matched disabled/gated lines: ${hits.length}\n- Scope: static source inventory only; not live runtime verification.\n\n## Safety rule\n\nA control is not considered ready merely because it is clickable. Any consequential action requires a real backend command contract, server-side authorization, workspace binding where applicable, and verified outcome evidence. Loading/busy and invalid-input guards remain enabled as protective behavior.\n\n## Inventory\n\n${hits.map(h=>`- \`${h.file}:${h.line}\` — \`${h.excerpt.replace(/`/g,"'")}\``).join('\n')}\n`);
console.log(`P98 MODULE READINESS INVENTORY: PASS (${files.length} source files scanned; ${hits.length} gated/disabled lines recorded)`);
