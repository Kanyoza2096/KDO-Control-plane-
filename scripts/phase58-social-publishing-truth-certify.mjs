import fs from 'node:fs';
import path from 'node:path';
const root = process.cwd();
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const social = read('src/pages/SocialAccounts/index.tsx');
const content = read('src/pages/ContentEngine/index.tsx');
const queue = read('src/pages/ContentEngine/PublishingQueueTable.tsx');
const candidates = read('src/pages/ContentEngine/TopicCandidatesList.tsx');
const api = read('src/lib/apiClient.ts');
const checks = [
  ['social account resource cache is workspace-scoped', social.includes("queryKey={['social', 'live', workspaceId]}"), 'social cache key omits workspace context'],
  ['social account invalidation is workspace-scoped', (social.match(/invalidateQueries\(\{ queryKey: \['social', 'live', workspaceId\] \}\)/g) || []).length >= 2, 'mutation invalidation does not target current workspace'],
  ['social account API rejects missing workspace', api.includes('Workspace context required for social accounts'), 'social read has no workspace guard'],
  ['provider status recognizes authoritative available field', social.includes('res?.available === true'), 'provider UI expects a mismatched status field'],
  ['provider connection unknown is distinct from not connected', social.includes("const unknown = res?.status === 'unknown' || res?.available == null") && social.includes("setProviderState(unknown ? 'unknown'") && api.includes("status: 'unknown'"), 'provider uncertainty is collapsed into disconnected'],
  ['provider status errors are surfaced to the operator', api.includes('Integrations endpoint unavailable.') && social.includes('Provider status unavailable'), 'provider status errors are hidden'],
  ['missing integration state remains unknown', api.includes('did not provide an authoritative X/Twitter connection state'), 'missing integration record is treated as false'],
  ['direct dispatch button is not presented without a wired command', !queue.includes('Dispatch Now') && queue.includes('GOVERNED DISPATCH REQUIRED'), 'queue suggests direct dispatch although handler is not wired'],
  ['candidate queue action is not presented as executable when unwired', !candidates.includes('Add to Queue') && candidates.includes('QUEUE ACTION UNAVAILABLE'), 'candidate page exposes a nonfunctional queue action'],
  ['content page no longer claims unavailable actions execute', !content.includes('Direct dispatch is not wired on this surface'), 'dead action handler remains'],
  ['content candidate reads are workspace-guarded', content.includes('Select a workspace to load its content candidates and publishing queue.'), 'content data can imply tenant-independent data'],
  ['no fixture data introduced in target pages', !/mock[A-Z]?Data|fake[A-Z]?Data|SAMPLE_(SOCIAL|POST|QUEUE)|demoAccounts/i.test(social + content + queue + candidates), 'possible mock data marker in target pages'],
];
let failed = 0;
for (const [name, ok, reason] of checks) {
  console.log(`${ok ? 'PASS' : 'FAIL'} — ${name}${ok ? '' : `: ${reason}`}`);
  if (!ok) failed++;
}
console.log(`Phase 58 certification: ${checks.length - failed}/${checks.length} PASS`);
if (failed) process.exit(1);
