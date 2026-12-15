#!/usr/bin/env node
/**
 * Phase 170 — AI Brain cognitive observability certification.
 *
 * Proves that the AI Brain surface projects only real backend evidence,
 * distinguishes verified/observed/partial/architecture-only/not-exposed/
 * unavailable states, and keeps search/filter/sort/expand/refresh/navigation
 * wired to real data. It does not claim any backend route is live.
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { AIBrainHeader } from '../src/pages/AIBrain/AIBrainHeader.tsx';
import { BrainOverview } from '../src/pages/AIBrain/BrainOverview.tsx';
import { CognitionPipeline } from '../src/pages/AIBrain/CognitionPipeline.tsx';
import { MindActivityExplorer } from '../src/pages/AIBrain/MindActivityExplorer.tsx';
import { AIProfileInventory } from '../src/pages/AIBrain/AIProfileInventory.tsx';
import { CapabilityTelemetryStatus } from '../src/pages/AIBrain/CapabilityTelemetryStatus.tsx';
import {
  COGNITIVE_ARCHITECTURE_PATH,
  NOT_EXPOSED_CAPABILITIES,
  PROVENANCE_LABELS,
  filterCapabilities,
  filterMindEvents,
  filterProfiles,
  findMindChannel,
  formatTimestamp,
  isoFromMs,
  projectAIConfig,
  projectCapabilities,
  projectControlPlane,
  projectHealth,
  projectMind,
  projectProfiles,
  rawJsonForDisclosure,
  redactForDisclosure,
  resolveSourceState,
  sortMindEvents,
  sortProfiles,
} from '../src/pages/AIBrain/brainProjection.ts';
import { PAGE_BY_ID } from '../src/pages/registry.tsx';
import { getPageContractAlignment } from '../src/lib/pageContractAlignment.ts';

const ROOT = resolve(dirname(new URL(import.meta.url).pathname), '..');
const failures = [];
const check = (condition, message) => { if (!condition) failures.push(message); };
const read = (path) => readFileSync(resolve(ROOT, path), 'utf8');
const aiBrainFiles = [
  'src/pages/AIBrain/index.tsx',
  'src/pages/AIBrain/AIBrainHeader.tsx',
  'src/pages/AIBrain/AIBrainPrimitives.tsx',
  'src/pages/AIBrain/BrainOverview.tsx',
  'src/pages/AIBrain/CognitionPipeline.tsx',
  'src/pages/AIBrain/MindActivityExplorer.tsx',
  'src/pages/AIBrain/AIProfileInventory.tsx',
  'src/pages/AIBrain/CapabilityTelemetryStatus.tsx',
  'src/pages/AIBrain/brainProjection.ts',
];

// ─── Mind projection: explicit counts, rows, missing data and fallbacks ───
const mindPayload = {
  counts: { decisions: 5, proposals: 2, conditions: 1, total: 8 },
  recent_decisions: [
    { id: 'd1', title: 'Approve plan', description: 'Council approved the plan.', created_at: '2026-12-01T10:00:00Z' },
  ],
  recent_proposals: [
    { id: 'p1', summary: 'Draft plan', timestamp: '2026-12-02T10:00:00Z' },
  ],
  recent_conditions: [],
  observed_at: '2026-12-03T00:00:00Z',
};
const mind = projectMind(mindPayload);
assert.equal(mind.provenance, 'VERIFIED', 'explicit counts plus rows must be VERIFIED');
assert.equal(mind.total, 8, 'explicit total must be preserved');
assert.equal(mind.totalState, 'VERIFIED', 'explicit total must be VERIFIED');
assert.equal(mind.counts.decision, 5, 'explicit decision count must win over row length');
assert.equal(mind.counts.proposal, 2, 'explicit proposal count must win over row length');
assert.equal(mind.counts.condition, 1, 'explicit condition count must be preserved');
assert.equal(mind.channels[0].countState, 'VERIFIED', 'explicit channel count must be VERIFIED');
assert.equal(mind.channels[0].rowsPresent, true, 'decision rows must be observed');
assert.equal(mind.observedAt, '2026-12-03T00:00:00Z', 'payload observed_at must be preserved');
assert.equal(findMindChannel(mind, 'decision')?.key, 'recent_decisions', 'decision channel lookup must work');

const emptyMind = projectMind({});
assert.equal(emptyMind.provenance, 'UNKNOWN', 'empty mind payload must stay UNKNOWN');
assert.equal(emptyMind.total, null, 'missing total must stay null, not zero');
assert.equal(emptyMind.events.length, 0, 'missing collections must not create rows');
assert.ok(emptyMind.channels.every((channel) => channel.count === null), 'missing channels must not be zero');

const partialMind = projectMind({ recent_decisions: [{ id: 'd1' }] });
assert.equal(partialMind.provenance, 'PARTIAL', 'one present channel must be PARTIAL');
assert.equal(partialMind.counts.decision, 1, 'row-derived count must be OBSERVED');
assert.equal(partialMind.counts.proposal, null, 'missing proposal count must stay null');
assert.equal(partialMind.total, 1, 'partial total must sum only present channels');
assert.equal(partialMind.totalState, 'PARTIAL', 'partial total must be PARTIAL');

const genericMind = projectMind({
  recent_events: [
    { id: 'e1', type: 'proposal', title: 'Proposal event' },
    { id: 'e2', type: 'condition', title: 'Condition event' },
  ],
});
assert.equal(genericMind.channels.length, 1, 'generic recent_events must be used only when primary channels are absent');
assert.equal(genericMind.channels[0].key, 'recent_events', 'generic channel key must be preserved');
assert.equal(genericMind.events.length, 2, 'generic events must be projected');
assert.equal(genericMind.events[0].category, 'proposal', 'generic event category must be inferred');
assert.equal(genericMind.events[1].category, 'condition', 'generic event category must be inferred');
assert.equal(genericMind.provenance, 'OBSERVED', 'generic rows must be OBSERVED');

const fieldMind = projectMind({
  recent_decisions: [
    { decision_id: 'dec-9', event_name: 'Council approval', message: 'Approved', occurred_at: '2026-12-04T00:00:00Z' },
  ],
});
assert.equal(fieldMind.events[0].id, 'dec-9', 'decision_id must be used as event id');
assert.equal(fieldMind.events[0].title, 'Council approval', 'event_name must be used as title');
assert.equal(fieldMind.events[0].detail, 'Approved', 'message must be used as detail');
assert.equal(fieldMind.events[0].timestamp, '2026-12-04T00:00:00Z', 'occurred_at must be used as timestamp');
assert.equal(fieldMind.events[0].channelKey, 'recent_decisions', 'channel key must be attached to each event');

const fallbackEvent = projectMind({ recent_proposals: [{}] }).events[0];
assert.match(fallbackEvent.title, /Director proposals record 1/, 'missing title must fall back without inventing content');
assert.match(fallbackEvent.detail, /No additional detail/, 'missing detail must be disclosed');

// ─── Explorer filtering and sorting ───────────────────────────────────────
const explorerEvents = [
  { id: '1', channelKey: 'k', category: 'decision', categoryLabel: 'Decision', title: 'Alpha decision', detail: 'approved', timestamp: '2026-12-01T00:00:00Z', raw: {} },
  { id: '2', channelKey: 'k', category: 'proposal', categoryLabel: 'Proposal', title: 'Beta proposal', detail: 'draft', timestamp: '2026-12-03T00:00:00Z', raw: {} },
  { id: '3', channelKey: 'k', category: 'condition', categoryLabel: 'Condition', title: 'Gamma condition', detail: 'changed', timestamp: null, raw: {} },
];
assert.equal(filterMindEvents(explorerEvents, 'alpha', 'all').length, 1, 'text search must filter events');
assert.equal(filterMindEvents(explorerEvents, 'draft', 'all').length, 1, 'detail search must filter events');
assert.equal(filterMindEvents(explorerEvents, '', 'proposal').length, 1, 'category filter must work');
assert.equal(filterMindEvents(explorerEvents, 'no-match', 'all').length, 0, 'non-matching search must return no rows');
assert.deepEqual(sortMindEvents(explorerEvents, 'newest').map((event) => event.id), ['2', '1', '3'], 'newest sort must order valid timestamps and put missing time last');
assert.deepEqual(sortMindEvents(explorerEvents, 'oldest').map((event) => event.id), ['1', '2', '3'], 'oldest sort must order valid timestamps and put missing time last');
assert.deepEqual(sortMindEvents(explorerEvents, 'title').map((event) => event.id), ['1', '2', '3'], 'title sort must be alphabetical');

// ─── Profiles, configuration, capabilities, health and control plane ─────
const profiles = projectProfiles({
  profiles: [
    { id: 'p1', name: 'Support', role: 'assistant', status: 'active', base_model: 'gemini', created_at: '2026-12-01T00:00:00Z' },
    { profile_id: 'p2', display_name: 'Ops', state: 'idle', model: 'flash' },
  ],
});
assert.equal(profiles.observed, true, 'profile collection must be observed');
assert.equal(profiles.rows.length, 2, 'profile rows must be projected');
assert.equal(profiles.rows[0].baseModel, 'gemini', 'base_model must be projected');
assert.equal(profiles.rows[1].status, 'idle', 'state must be projected as status');
assert.deepEqual(profiles.statuses, ['active', 'idle'], 'profile statuses must be discoverable');
assert.equal(projectProfiles({}).observed, false, 'missing profile collection must not be observed');
assert.equal(projectProfiles({ profiles: [] }).observed, true, 'empty profile collection is an observed empty result');
assert.equal(filterProfiles(profiles.rows, 'ops', 'all').length, 1, 'profile text search must work');
assert.equal(filterProfiles(profiles.rows, '', 'active').length, 1, 'profile status filter must work');
assert.equal(sortProfiles(profiles.rows, 'name')[0].name, 'Ops', 'profile name sort must work');
assert.equal(sortProfiles(profiles.rows, 'status')[0].status, 'active', 'profile status sort must work');

const config = projectAIConfig({
  config: { provider: 'openai', model: 'gpt', configured: true, status: 'ok', routing_strategy: 'fallback' },
});
assert.equal(config.provider, 'openai', 'provider must be projected');
assert.equal(config.model, 'gpt', 'model must be projected');
assert.equal(config.provenance, 'VERIFIED', 'explicit route fields must be VERIFIED');
assert.ok(config.fields.some((field) => field.label === 'Routing strategy'), 'known route fields must be projected');
assert.equal(projectAIConfig({}).observed, false, 'empty config must not be observed');
assert.equal(projectAIConfig({ ok: true }).provenance, 'UNKNOWN', 'ok-only config must stay UNKNOWN');

const capabilities = projectCapabilities({
  capabilities: ['alpha', 'beta'],
  packs: [{ name: 'Pack A', capabilities: ['alpha'] }],
  source: 'sector_pack_portfolio',
});
assert.equal(capabilities.observed, true, 'capability portfolio must be observed');
assert.equal(capabilities.derived, true, 'sector-pack portfolio must be DERIVED');
assert.equal(capabilities.rows.length, 2, 'capability rows must be projected');
assert.equal(capabilities.packCount, 1, 'pack count must be preserved');
const derivedCapabilities = projectCapabilities({
  capabilities: [],
  packs: [{ name: 'Pack A', capabilities: [{ name: 'Alpha' }] }],
  source: 'sector_pack_portfolio',
});
assert.equal(derivedCapabilities.rows.length, 1, 'capabilities must be derived from packs when top-level list is empty');
assert.equal(derivedCapabilities.rows[0].pack, 'Pack A', 'derived capability pack must be preserved');
assert.equal(projectCapabilities({}).observed, false, 'empty capability payload must not be observed');
assert.equal(filterCapabilities(capabilities.rows, 'alpha').length, 1, 'capability search must work');

const health = projectHealth({
  status: 'ok',
  services: { api: { status: 'healthy' }, db: { ok: false }, cache: {} },
  uptime_seconds: 120,
  observed_at: '2026-12-01T00:00:00Z',
});
assert.equal(health.serviceCount, 3, 'service count must be reported');
assert.equal(health.healthyCount, 1, 'only explicitly healthy services must be counted');
assert.equal(health.provenance, 'VERIFIED', 'status plus services must be VERIFIED');
assert.equal(health.uptimeSeconds, 120, 'uptime must be projected');
assert.equal(health.services.find((service) => service.name === 'cache').healthy, null, 'unknown service state must stay null');
assert.equal(projectHealth({ status: 'ok' }).provenance, 'PARTIAL', 'status without service inventory must be PARTIAL');
assert.equal(projectHealth({}).provenance, 'UNKNOWN', 'empty health payload must stay UNKNOWN');

const controlPlane = projectControlPlane({
  truth: 'OBSERVED',
  resources: [{ kind: 'agent' }, { kind: 'tool' }, { kind: 'agent' }],
  kindStatus: { agent: 'OBSERVED' },
  authority: 'projection-only',
  observed_at: '2026-12-01T00:00:00Z',
});
assert.equal(controlPlane.resourceCount, 3, 'resource count must be preserved');
assert.equal(controlPlane.kindCounts.agent, 2, 'resource kinds must be counted');
assert.equal(controlPlane.provenance, 'VERIFIED', 'OBSERVED truth with resources must be VERIFIED');
assert.equal(projectControlPlane({}).observed, false, 'empty control-plane payload must not be observed');
assert.equal(projectControlPlane({ truth: 'UNKNOWN', resources: [] }).provenance, 'PARTIAL', 'non-OBSERVED truth must stay PARTIAL');

// ─── Source-state resolution and disclosure redaction ─────────────────────
assert.equal(resolveSourceState({ isError: true, isLoading: false, hasData: false, payloadState: 'OBSERVED' }), 'UNAVAILABLE', 'failed source without data must be UNAVAILABLE');
assert.equal(resolveSourceState({ isError: true, isLoading: false, hasData: true, payloadState: 'OBSERVED' }), 'STALE', 'failed refresh with retained data must be STALE');
assert.equal(resolveSourceState({ isError: false, isLoading: true, hasData: false, payloadState: 'UNKNOWN' }), 'LOADING', 'in-flight source must be LOADING');
assert.equal(resolveSourceState({ isError: false, isLoading: false, hasData: false, payloadState: 'OBSERVED' }), 'UNKNOWN', 'missing data must stay UNKNOWN');
assert.equal(resolveSourceState({ isError: false, isLoading: false, hasData: true, payloadState: 'PARTIAL' }), 'PARTIAL', 'partial payload must remain PARTIAL');

const redacted = redactForDisclosure({
  system_prompt: 'do not disclose',
  api_key: 'secret',
  prompt: 'private',
  nested: { token: 'secret' },
  keep: 'ok',
});
assert.equal(redacted.system_prompt, '[redacted]', 'system_prompt must be redacted');
assert.equal(redacted.api_key, '[redacted]', 'api_key must be redacted');
assert.equal(redacted.prompt, '[redacted]', 'prompt must be redacted');
assert.equal(redacted.nested.token, '[redacted]', 'nested token must be redacted');
assert.equal(redacted.keep, 'ok', 'non-sensitive fields must be retained');
const raw = rawJsonForDisclosure({ system_prompt: 'secret', keep: 'ok' });
assert.ok(!raw.includes('secret'), 'raw disclosure must not contain the sensitive value');
assert.ok(raw.includes('[redacted]'), 'raw disclosure must visibly redact sensitive values');

assert.equal(formatTimestamp(null), 'not supplied', 'missing timestamp must be disclosed');
assert.equal(formatTimestamp('not-a-date'), 'not-a-date', 'invalid timestamp must be returned without invention');
assert.equal(isoFromMs(0), null, 'missing dataUpdatedAt must not produce a date');
assert.ok(isoFromMs(Date.UTC(2026, 0, 1)).includes('2026'), 'valid dataUpdatedAt must produce an ISO date');

// ─── Static architecture and gap registers ────────────────────────────────
assert.ok(COGNITIVE_ARCHITECTURE_PATH.length >= 5, 'canonical architecture path must be present');
assert.ok(NOT_EXPOSED_CAPABILITIES.some((gap) => gap.id === 'neural-topology'), 'neural topology gap must be declared');
assert.ok(NOT_EXPOSED_CAPABILITIES.some((gap) => gap.id === 'training'), 'training gap must be declared');
assert.ok(NOT_EXPOSED_CAPABILITIES.some((gap) => gap.id === 'memory'), 'memory/learning gap must be declared');
assert.ok(NOT_EXPOSED_CAPABILITIES.some((gap) => gap.id === 'model-performance'), 'model performance gap must be declared');
assert.equal(PROVENANCE_LABELS.ARCHITECTURE, 'ARCH ONLY', 'architecture-only label must be explicit');
assert.equal(PROVENANCE_LABELS.NOT_EXPOSED, 'NOT EXPOSED', 'not-exposed label must be explicit');

// ─── Component render smoke: every distinct surface must render ───────────
const smokeSources = [
  { id: 'mind', label: 'Workspace mind events', route: 'GET /organism/mind', scope: 'workspace', state: 'VERIFIED', detail: mind.summary, rows: mind.total, payloadObservedAt: mind.observedAt, readAt: '2026-12-03T00:00:00Z' },
  { id: 'profiles', label: 'Workspace AI profiles', route: 'GET /workspaces/{workspace_id}/ai-profiles', scope: 'workspace', state: 'OBSERVED', detail: profiles.summary, rows: profiles.rows.length, payloadObservedAt: null, readAt: '2026-12-03T00:00:00Z' },
];
const smokeHtml = renderToStaticMarkup(createElement('div', null,
  createElement(AIBrainHeader, { workspaceId: 'ws-1', sourcesBound: 6, sourcesTotal: 6, lastReadAt: '2026-12-03T00:00:00Z', isRefreshing: false, onRefresh: () => {}, partial: false }),
  createElement(BrainOverview, { mind, profiles, controlPlane, mindState: 'VERIFIED', profilesState: 'OBSERVED', controlPlaneState: 'VERIFIED', sourcesBound: 6, sourcesTotal: 6 }),
  createElement(CognitionPipeline, { mind, mindState: 'VERIFIED', controlPlane, controlPlaneState: 'VERIFIED', onSelectCategory: () => {}, onOpenPage: () => {} }),
  createElement(MindActivityExplorer, { mind, mindState: 'VERIFIED', isFetching: false, error: null, onRefresh: () => {}, onOpenPage: () => {}, category: 'all', onCategoryChange: () => {} }),
  createElement(AIProfileInventory, { profiles, config, profilesState: 'OBSERVED', configState: 'VERIFIED', isFetching: false, error: null, onRefresh: () => {}, onOpenPage: () => {} }),
  createElement(CapabilityTelemetryStatus, { capabilities, health, controlPlane, sources: smokeSources, capabilityState: 'DERIVED', healthState: 'VERIFIED', controlPlaneState: 'VERIFIED', isFetching: false, onRefresh: () => {}, onOpenPage: () => {} }),
));
for (const text of ['AI Brain', 'Cognition', 'Mind Activity', 'AI Profile', 'Capability', 'ARCH ONLY', 'NOT EXPOSED', 'VERIFIED']) {
  check(smokeHtml.includes(text), `rendered AI Brain surface must include ${text}`);
}

// ─── Static page checks: real interactions, no fake telemetry ─────────────
for (const file of aiBrainFiles) {
  check(existsSync(resolve(ROOT, file)), `${file} must exist`);
  if (!existsSync(resolve(ROOT, file))) continue;
  const source = read(file);
  check(!/Math\.random\s*\(/.test(source), `${file} must not generate random telemetry`);
  check(!/setInterval\s*\(/.test(source), `${file} must not run an independent fake polling loop`);
  check(!/setTimeout\s*\(/.test(source), `${file} must not fabricate delayed activity`);
  check(!/LiveStatusDot|status-live|OperationalActivityIndicator/.test(source), `${file} must not imply a live stream indicator`);
}

const index = read('src/pages/AIBrain/index.tsx');
check(index.includes('useBackendQuery'), 'AI Brain must use workspace-scoped backend query hooks');
check(index.includes('canQueryWorkspace'), 'AI Brain must gate workspace reads on workspace context');
check(index.includes('api.getOrganismMind'), 'AI Brain must read the existing mind endpoint');
check(index.includes('api.getAIProfiles'), 'AI Brain must read the existing workspace AI profiles endpoint');
check(index.includes('api.getAIConfig'), 'AI Brain must read the existing AI configuration endpoint');
check(index.includes('api.getAIControlPlaneSnapshot'), 'AI Brain must read the existing AI control-plane projection');
check(index.includes('api.getCapabilities'), 'AI Brain must read the existing capability portfolio');
check(index.includes('api.getSystemHealth'), 'AI Brain must read the existing gateway health contract');
check(!index.includes('EnterpriseFilterBar'), 'the old non-filtering EnterpriseFilterBar must not remain on AI Brain');
check(!index.includes('NeuralNetworkViz'), 'the old neural visual must not remain');
check(!index.includes('TrainingProgress'), 'the old training placeholder must not remain');
check(!index.includes('ModelPerformance'), 'the old model-performance placeholder must not remain');
check(index.includes('onOpenPage={setCurrentPage}'), 'AI Brain must navigate through the real page registry');
check(index.includes('Partial evidence read'), 'AI Brain must disclose partial source reads');
check(index.includes('Workspace context is not bound'), 'AI Brain must disclose an unbound workspace');
check(index.includes('No synthetic topology, activity, performance, training, memory or learning metrics'), 'AI Brain must state the synthetic-telemetry boundary');

const explorer = read('src/pages/AIBrain/MindActivityExplorer.tsx');
check(explorer.includes('value={query}') && explorer.includes('setQuery'), 'mind explorer search must be wired');
check(explorer.includes('aria-label="Search mind activity and evidence"'), 'mind explorer search must be accessible');
check(explorer.includes('aria-label="Sort mind activity"'), 'mind explorer sort must be accessible');
check(explorer.includes('MIND_SORT_OPTIONS'), 'mind explorer must use real sort options');
check(explorer.includes('aria-expanded={expanded}'), 'mind explorer rows must expose expand state');
check(explorer.includes('onToggle'), 'mind explorer rows must have a real expand handler');
check(explorer.includes('<details'), 'raw mind records must stay behind deliberate disclosure');
check(explorer.includes('Raw backend record (redacted)'), 'raw mind records must be labelled and redacted');
check(explorer.includes('onCategoryChange'), 'mind explorer category filters must be wired');
check(explorer.includes('onRefresh'), 'mind explorer refresh must be wired');
check(explorer.includes("onOpenPage('council')") && explorer.includes("onOpenPage('director')") && explorer.includes("onOpenPage('condition')"), 'mind explorer must navigate to real source surfaces');

const profilesUi = read('src/pages/AIBrain/AIProfileInventory.tsx');
check(profilesUi.includes('value={query}') && profilesUi.includes('setQuery'), 'profile search must be wired');
check(profilesUi.includes('aria-label="Search AI profiles"'), 'profile search must be accessible');
check(profilesUi.includes('aria-label="Filter AI profiles by status"'), 'profile status filter must be accessible');
check(profilesUi.includes('aria-label="Sort AI profiles"'), 'profile sort must be accessible');
check(profilesUi.includes('aria-expanded={expanded}'), 'profile rows must expose expand state');
check(profilesUi.includes('<details'), 'raw profile and routing records must stay behind deliberate disclosure');
check(profilesUi.includes('Raw profile record (redacted)'), 'raw profile records must be labelled and redacted');
check(profilesUi.includes('Raw routing configuration (redacted)'), 'raw routing configuration must be labelled and redacted');
check(profilesUi.includes('Latency, throughput, quality, token cost, VRAM and training metrics'), 'profile inventory must disclose missing performance telemetry');
check(profilesUi.includes("onOpenPage('aiprofiles')") && profilesUi.includes("onOpenPage('ai-fabric')") && profilesUi.includes("onOpenPage('ai-control-plane')"), 'profile inventory must navigate to real AI surfaces');

const capabilityUi = read('src/pages/AIBrain/CapabilityTelemetryStatus.tsx');
check(capabilityUi.includes('value={capabilityQuery}') && capabilityUi.includes('setCapabilityQuery'), 'capability search must be wired');
check(capabilityUi.includes('aria-label="Search capability portfolio"'), 'capability search must be accessible');
check(capabilityUi.includes('aria-expanded={showServices}'), 'service inventory expand must expose state');
check(capabilityUi.includes('setShowServices'), 'service inventory expand must have a real handler');
check(capabilityUi.includes('NOT_EXPOSED_CAPABILITIES'), 'backend gap register must be rendered');
check(capabilityUi.includes('No synthetic topology, activity, performance, training, memory or'), 'gap register must state the no-synthetic boundary');
check(capabilityUi.includes("onOpenPage('capabilities')") && capabilityUi.includes("onOpenPage('system-command-center')") && capabilityUi.includes("onOpenPage('organism-intelligence')"), 'telemetry status must navigate to real source surfaces');

const pipeline = read('src/pages/AIBrain/CognitionPipeline.tsx');
check(pipeline.includes('onSelectCategory'), 'pipeline channel inspection must be wired');
check(pipeline.includes('COGNITIVE_ARCHITECTURE_PATH'), 'pipeline must render the static architecture path');
check(pipeline.includes('Architecture only'), 'pipeline must label the architecture lane as architecture-only');
check(pipeline.includes('ARCHITECTURE_PATH_SOURCE'), 'pipeline must disclose the architecture source');
check(pipeline.includes('A missing channel is'), 'pipeline must state that absence is UNKNOWN, not zero');

const overview = read('src/pages/AIBrain/BrainOverview.tsx');
check(overview.includes('sm:grid-cols-2') && overview.includes('lg:grid-cols-3') && overview.includes('2xl:grid-cols-6'), 'brain overview must be responsive');
check(overview.includes('ProvenancePill'), 'brain overview must label evidence provenance');

const header = read('src/pages/AIBrain/AIBrainHeader.tsx');
check(header.includes('role="progressbar"'), 'source coverage must expose progress semantics');
check(header.includes('BACKEND-REPORTED'), 'header must use the evidence-neutral backend-reported status label');
check(header.includes('BACKEND-BOUND'), 'header must retain the backend-bound contract status');
check(header.includes('Polling is not proof of live cognition'), 'header must not imply live cognition');
check(header.includes('ProvenanceLegend'), 'header must explain evidence labels');

const css = read('src/pages/AIBrain/ai-brain.css');
check(css.includes('.aib-panel'), 'AI Brain scoped panel styles must exist');
check(css.includes('.aib-rail'), 'AI Brain pipeline rail style must exist');
check(css.includes('.aib-evidence-row'), 'AI Brain evidence row style must exist');
check(css.includes('@media (prefers-reduced-motion: reduce)'), 'AI Brain motion must respect reduced-motion preferences');

// ─── Registry and contract alignment ──────────────────────────────────────
const brainPage = PAGE_BY_ID.brain;
check(Boolean(brainPage), 'brain route must remain registered');
check(brainPage?.label === 'AI Brain', 'brain route label must remain AI Brain');
check(brainPage?.level === 'intelligence', 'brain route must remain in the intelligence level');
const brainContract = getPageContractAlignment('brain');
check(brainContract.status === 'backend-bound', 'brain contract must remain backend-bound');
check(brainContract.mutationMethods.length === 0, 'brain page must not declare mutations');
for (const method of ['getOrganismMind', 'getAIProfiles', 'getAIConfig', 'getAIControlPlaneSnapshot', 'getCapabilities', 'getSystemHealth']) {
  check(brainContract.apiMethods.includes(method), `brain contract must declare ${method}`);
}
check(brainContract.notes.includes('Neural topology'), 'brain contract must disclose the neural topology gap');
check(brainContract.notes.includes('never synthesized'), 'brain contract must disclose the no-synthesis boundary');

for (const pageId of ['council', 'director', 'condition', 'aiprofiles', 'ai-fabric', 'ai-control-plane', 'capabilities', 'system-command-center', 'organism-intelligence']) {
  check(Boolean(PAGE_BY_ID[pageId]), `navigation target ${pageId} must be a registered route`);
}

if (failures.length) {
  console.error(`FAIL phase170 AI Brain certification (${failures.length} failures)`);
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}

console.log(`PASS phase170 AI Brain certification: ${aiBrainFiles.length} AI Brain files, ${COGNITIVE_ARCHITECTURE_PATH.length} architecture steps, ${NOT_EXPOSED_CAPABILITIES.length} declared backend gaps, ${brainContract.apiMethods.length} read contracts`);
