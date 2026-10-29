import fs from 'node:fs';
import assert from 'node:assert/strict';

const root = new URL('../src/pages/ContentEngine/', import.meta.url);
const page = fs.readFileSync(new URL('index.tsx', root), 'utf8');
const candidateList = fs.readFileSync(new URL('TopicCandidatesList.tsx', root), 'utf8');
const queueTable = fs.readFileSync(new URL('PublishingQueueTable.tsx', root), 'utf8');
const types = fs.readFileSync(new URL('types.ts', root), 'utf8');
const checks = [];
function check(name, fn) { fn(); checks.push(name); }
check('content candidates are sourced from backend API', () => assert.match(page, /api\.getContentCandidates\(\)/));
check('publishing queue is sourced from backend API', () => assert.match(page, /api\.getContentQueue\(\)/));
check('unexpected response shapes surface an explicit error', () => assert.match(page, /Backend response did not contain the expected/));
check('workspace is required before loading tenant content', () => assert.match(page, /if \(!workspaceId\)/));
check('stale data is cleared on refresh failure', () => assert.match(page, /setCandidates\(\[\]\);\s*setQueue\(\[\]\);/));
check('refresh is operator initiated rather than fake realtime polling', () => { assert.match(page, /Refresh content data/); assert.doesNotMatch(page, /setInterval\(loadData,\s*5000\)/); });
check('engagement score is not converted into invented reach', () => { assert.match(page, /predictedEngagement: numberOrNull/); assert.doesNotMatch(page, /engagementPred\s*\*\s*1000/); });
check('AI provenance is shown only when backend says AI', () => { assert.match(page, /c\?\.generated_by === 'ai'/); assert.doesNotMatch(page, /suggestedByAI:\s*true/); });
check('missing scores remain unavailable', () => { assert.match(candidateList, /Not provided/); assert.match(page, /numberOrNull/); });
check('unknown queue statuses remain unknown', () => { assert.match(page, /: 'unknown'/); assert.match(types, /'unknown'/); assert.match(queueTable, /STATUS UNKNOWN/); });
check('unsupported queue and dispatch actions are not presented as executable controls', () => { assert.doesNotMatch(candidateList, /Add to Queue/); assert.match(candidateList, /QUEUE ACTION UNAVAILABLE/); assert.doesNotMatch(queueTable, /Dispatch Now/); assert.match(queueTable, /GOVERNED DISPATCH REQUIRED/); });
check('no automatic live-feed claim or simulated data source', () => { assert.doesNotMatch(page, /REAL-TIME FEED|mockData|mock data|simulated data/i); });
console.log(`Phase 56 Business Operations Content Truth: ${checks.length}/${checks.length} passed`);
for (const item of checks) console.log(`PASS ${item}`);
