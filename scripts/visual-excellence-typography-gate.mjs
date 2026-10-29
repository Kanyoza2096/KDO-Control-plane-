import fs from 'node:fs';
const root = new URL('..', import.meta.url).pathname;
const typography = fs.readFileSync(new URL('../src/styles/typography.css', import.meta.url), 'utf8');
const mobile = fs.readFileSync(new URL('../src/styles/mobile-convergence.css', import.meta.url), 'utf8');
const checks = [
  ['no global mobile 14px control override', !typography.includes('.kdo-app-shell button, .kdo-app-shell a { font-size: 14px')],
  ['mobile controls use compact 12px typography', typography.includes('.kdo-app-shell button, .kdo-app-shell a { font-size: 12px; }')],
  ['mobile inputs use compact 13px typography', typography.includes('.kdo-app-shell input, .kdo-app-shell select, .kdo-app-shell textarea { font-size: 13px; }')],
  ['mobile headings remain compact', typography.includes('font-size: clamp(1.2rem, 5.5vw, 1.45rem)')],
  ['no legacy global 11px hard-floor selector', !typography.includes('[class*="text-[6px]"]')],
  ['mobile scroll padding has no fixed-nav reservation', mobile.includes('padding-bottom: calc(1.25rem + env(safe-area-inset-bottom))') && !mobile.includes('4.9rem')],
  ['no fixed mobile bottom navigation rule', !mobile.includes('position: fixed')],
  ['touch target remains dimension-based', mobile.includes('.kdo-mobile-realtime { width: 36px; min-height: 36px; }')],
];
let failed=0; for (const [name,ok] of checks) { console.log(`${ok?'PASS':'FAIL'} ${name}`); if(!ok) failed++; }
console.log(`Visual typography gate: ${checks.length-failed}/${checks.length}`);
process.exit(failed ? 1 : 0);
