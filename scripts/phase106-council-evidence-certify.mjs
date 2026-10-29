import fs from 'node:fs';
import assert from 'node:assert/strict';
const page = fs.readFileSync('src/pages/Council/index.tsx','utf8');
const header = fs.readFileSync('src/pages/Council/CouncilHeader.tsx','utf8');
const store = fs.readFileSync('src/store/useStore.ts','utf8');
const consensus = fs.readFileSync('src/pages/Council/ConsensusMeter.tsx','utf8');
const pipeline = fs.readFileSync('src/pages/Council/DecisionPipeline.tsx','utf8');
for (const [name, ok] of [
  ['member stable identity filter', page.includes('m.member_id') && page.includes('validMembers')],
  ['missing member confidence remains null', page.includes("typeof m.confidence === 'number' ? m.confidence : null")],
  ['missing proposal risk remains null', page.includes("typeof (open.riskScore ?? open.risk_score) === 'number' ? (open.riskScore ?? open.risk_score) : null")],
  ['unknown proposal status explicit', page.includes(": 'unknown'") && page.includes("'open', 'active'")],
  ['failed member refresh clears stale members', page.includes('setCouncilMembers([])')],
  ['failed history refresh clears stale proposal', header.includes('setActiveProposal(null)')],
  ['no-vote consensus does not render a fabricated zero gauge', consensus.includes('Consensus unavailable') && consensus.includes('recordedVotes > 0')],
  ['missing vote count is not promoted to zero', pipeline.includes("activeProposal.totalVotes ?? '—'")],
  ['store supports unknown nullable council metrics', store.includes("status: 'active' | 'inactive' | 'unknown' | 'voted_approve'") && store.includes('approvalPercentage?: number | null')],
]) { assert.ok(ok, name); console.log(`PASS ${name}`); }
console.log('P106 COUNCIL EVIDENCE CERTIFICATION: PASS (9 checks)');
