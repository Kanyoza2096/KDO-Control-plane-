import fs from 'node:fs'; import assert from 'node:assert/strict';
const brands=fs.readFileSync('src/pages/Brands/index.tsx','utf8'); const knowledge=fs.readFileSync('src/pages/KnowledgeBase/index.tsx','utf8'); const contract=fs.readFileSync('src/contracts/knowledge.ts','utf8');
const checks=[
 ['brand reads require workspace context',/enabled:\s*Boolean\(workspaceId\)/.test(brands)],
 ['brand creation uses governed command',brands.includes("runGovernedCommand('brand.create'")],
 ['brands without stable identity are omitted with disclosure',brands.includes('unidentifiableBrandRows') && brands.includes('No placeholder IDs were generated')],
 ['brand errors are distinguishable from empty results',/isError \? \(rows\.length \? 'warning' : 'error'\)/.test(brands) && brands.includes('Brand endpoint is unreachable')],
 ['knowledge indexing uses governed command',knowledge.includes("runGovernedCommand('knowledge.create'")],
 ['knowledge source truth defaults to UNKNOWN',contract.includes("'UNKNOWN'") && contract.includes("truth: allowedTruth.includes")],
 ['missing knowledge identity does not invent numbered IDs/titles',!contract.includes('`unknown-${index}`') && !contract.includes('`Knowledge ${index + 1}`')],
 ['knowledge records without IDs are omitted with disclosure',knowledge.includes('unidentifiableRecords') && knowledge.includes('No synthetic IDs were generated')],
 ['knowledge proven state requires provenance and evidence',contract.includes('Boolean(record.provenance.observedAt)') && contract.includes('record.provenance.evidenceFingerprint || record.provenance.evidenceRefs.length')],
]; for(const [n,ok] of checks){console.log(`${ok?'PASS':'FAIL'} ${n}`);assert.ok(ok,n)}
console.log(`P94 BRAND & KNOWLEDGE CERTIFICATION: PASS (${checks.length} checks)`);
