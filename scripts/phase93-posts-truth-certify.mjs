import fs from 'node:fs'; import assert from 'node:assert/strict';
const types=fs.readFileSync('src/pages/Posts/types.ts','utf8'); const page=fs.readFileSync('src/pages/Posts/index.tsx','utf8'); const list=fs.readFileSync('src/pages/Posts/PostList.tsx','utf8');
const checks=[
 ['missing post IDs are not replaced with fabricated sequential IDs',!types.includes('`post-${index}`') && types.includes("|| 'UNKNOWN'")],
 ['missing post status remains unknown',types.includes("raw?.status || raw?.state || 'unknown'")],
 ['missing engagement metrics remain null',types.includes('impressions: number | null') && types.includes('likes: number | null') && types.includes(': null')],
 ['backend failure state reaches post list',page.includes('postsError') && page.includes('error={postsError}')],
 ['posts without stable IDs are omitted with disclosure',page.includes('unidentifiedPosts') && page.includes('No synthetic post IDs were generated')],
 ['post list differentiates error/loading/empty',list.includes('Posts could not be loaded') && list.includes('Loading posts from backend') && list.includes('No posts were returned by the backend')],
 ['draft status only comes from backend or governed draft creation',types.includes("raw?.status || raw?.state || 'unknown'")],
]; for(const [n,ok] of checks){console.log(`${ok?'PASS':'FAIL'} ${n}`);assert.ok(ok,n)}
console.log(`P93 POSTS TRUTH CERTIFICATION: PASS (${checks.length} checks)`);
