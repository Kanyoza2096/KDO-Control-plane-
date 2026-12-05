import fs from 'node:fs'; import assert from 'node:assert/strict';
const dashboard=fs.readFileSync('src/pages/Dashboard/index.tsx','utf8');
const css=fs.readFileSync('src/styles/enterprise-refinement.css','utf8');
assert.ok(dashboard.includes('AUTHORITATIVE SITUATION'),'Mission Control identifies authoritative situation');
assert.ok(dashboard.includes('UNKNOWN'),'missing evidence remains unknown');
assert.ok(dashboard.includes('backend telemetry required'),'missing resource evidence is not replaced with fabricated values');
assert.ok(css.includes('.mc-hero { isolation: isolate; }'),'hero layering has an isolated stacking context');
assert.ok(css.includes('.mc-authority strong { overflow-wrap: anywhere; }'),'long authority values cannot overflow their cells');
console.log('P121 PASS — Mission Control hierarchy and evidence semantics remain explicit');

assert.ok(dashboard.includes('Mission Overview'),'landing view is named Mission Overview');
assert.ok(dashboard.includes('mc-overview-summary'),'first screen is a concise status summary');
assert.ok(dashboard.includes('<details className="mc-disclosure">'),'advanced content uses native disclosure sections');
assert.ok(dashboard.indexOf('<GovernedActionDesk />') > dashboard.indexOf('<details className="mc-disclosure">'),'governed controls are not mounted in the initial overview block');
assert.ok(dashboard.includes('Technical diagnostics'),'technical detail is clearly labelled');
assert.ok(dashboard.includes('governanceExpanded && <div className="mc-disclosure-content">'),'governance panels mount only when expanded');
assert.ok(dashboard.includes('diagnosticsExpanded && <div className="mc-disclosure-content">'),'technical panels mount only when expanded');
console.log('P121 COMPACT OVERVIEW PASS — summary-first layout and collapsed advanced details are present');
