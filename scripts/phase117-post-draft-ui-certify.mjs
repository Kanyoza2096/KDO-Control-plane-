import fs from 'node:fs'; import assert from 'node:assert/strict';
const composer=fs.readFileSync('src/pages/Posts/PostComposer.tsx','utf8'); const posts=fs.readFileSync('src/pages/Posts/index.tsx','utf8');
assert.ok(composer.includes('Compose Draft Post'),'composer is labelled as draft creation');
assert.ok(composer.includes('Create Draft Post'),'action label matches its operation');
assert.ok(!composer.includes('Schedule Broadcast'),'draft creation is not misrepresented as scheduling');
assert.ok(composer.includes('required'),'content field is required');
assert.ok(posts.includes("runGovernedCommand('posts.create_draft'"),'draft creation uses governed backend command');
console.log('P117 PASS — draft composer copy and backend command are aligned');
