#!/usr/bin/env node
/**
 * Phase 171 — Director publish-handoff authority grant certification.
 *
 * Exercises the owner-only control end to end against the real API client
 * transport with a stubbed network: the exact authority route, session-backed
 * credentials, response verification, conflict/error mapping and the absence
 * of any publish, schedule or mission side effect.
 */
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { build } from 'esbuild';

const ROOT = resolve(dirname(new URL(import.meta.url).pathname), '..');
const TMP = resolve(ROOT, '.tmp-p171');
const WORKSPACE = 'ws-p171';
const REASON = 'Authorize the single mission-bound Action Kernel publish handoff only.';

const checks = [];
const check = (condition, message) => {
  checks.push({ message, passed: Boolean(condition) });
  assert.ok(condition, message);
};
const read = (path) => readFileSync(resolve(ROOT, path), 'utf8');

// ─── Bundle the real modules with the deployment env the browser receives ──
mkdirSync(TMP, { recursive: true });
process.on('exit', () => { try { rmSync(TMP, { recursive: true, force: true }); } catch { /* best effort */ } });
writeFileSync(resolve(TMP, 'entry.ts'), `
export { DirectorPublishHandoffPanel, PublishHandoffAuthorityView, PublishHandoffConfirmation } from '../src/pages/Director/DirectorPublishHandoffPanel';
export * from '../src/lib/directorPublishHandoff';
export { useStore } from '../src/store/useStore';
export { api } from '../src/lib/apiClient';
export { deriveDirectorAgentId } from '../src/lib/directorWorkloadKeyStore';
`);
await build({
  entryPoints: [resolve(TMP, 'entry.ts')],
  outfile: resolve(TMP, 'bundle.mjs'),
  bundle: true,
  format: 'esm',
  platform: 'node',
  jsx: 'automatic',
  external: ['react', 'react/jsx-runtime', 'react-dom', 'react-dom/server', 'lucide-react'],
  define: { 'import.meta.env': JSON.stringify({ VITE_KCPG_REST_BASE: 'https://gw.example.com/api/v1' }) },
  logLevel: 'silent',
});

// The API client's endpoint policy compares against the page origin, and the
// store's persisted preferences need a storage target. Both are test doubles.
const memoryStorage = new Map();
globalThis.localStorage = {
  getItem: (key) => memoryStorage.get(key) ?? null,
  setItem: (key, value) => memoryStorage.set(key, String(value)),
  removeItem: (key) => memoryStorage.delete(key),
  clear: () => memoryStorage.clear(),
  key: () => null,
  get length() { return memoryStorage.size; },
};
globalThis.window = { location: { origin: 'https://gw.example.com' }, localStorage: globalThis.localStorage };

const mod = await import(resolve(TMP, 'bundle.mjs'));
const {
  DirectorPublishHandoffPanel,
  PublishHandoffAuthorityView,
  PublishHandoffConfirmation,
  grantDirectorPublishHandoff,
  verifyPublishHandoffGrant,
  describePublishHandoffFailure,
  normalizePublishHandoffReason,
  extractPublishHandoffAudit,
  useStore,
  api,
  deriveDirectorAgentId,
} = mod;

const agentId = await deriveDirectorAgentId(WORKSPACE);
const successPayload = (overrides = {}) => ({
  agent_id: agentId,
  workspace_id: WORKSPACE,
  status: 'active',
  granted_scopes: ['director:dispatch', 'director:publish_handoff', 'director:read'],
  authority_added: true,
  publish_handoff_route_only: true,
  swarm_scope_is_not_publish_authority: true,
  unrestricted_execution_authority: false,
  created_by: 'operator-1',
  ...overrides,
});

let calls = [];
function mockFetch(status, payload) {
  calls = [];
  globalThis.fetch = async (url, options = {}) => {
    calls.push({ url: String(url), options });
    return new Response(JSON.stringify(payload), { status, headers: { 'content-type': 'application/json' } });
  };
  return calls;
}

const isPublishOrMissionRoute = (url) => /\/(publish\/handoff|workflow\/trigger|schedule|missions|posts|commands)(\/|$|\?)/.test(url);

// ─── Happy path: exact authenticated request and verified response ─────────
useStore.setState({ workspaceId: WORKSPACE, operatorRole: 'owner', credentialStatus: 'active' });
mockFetch(200, successPayload({ audit_event: 'audit-42', audit_confirmed: true }));
const granted = await grantDirectorPublishHandoff({ reason: REASON, workspaceId: WORKSPACE });

check(granted.state === 'granted', 'a fully confirmed backend response must produce the granted state');
check(calls.length === 1, 'the grant must issue exactly one backend request');
check(calls[0].url === 'https://gw.example.com/director/workload/identities/director/publish-handoff-authority', 'the grant must call the Director publish-handoff authority route through the gateway origin');
check(calls[0].options.method === 'POST', 'the grant must use POST');
check(calls[0].options.credentials === 'include', 'the grant must reuse the existing session cookies');
check(calls[0].options.headers['X-Workspace-ID'] === WORKSPACE, 'the active workspace must be forwarded from the session state');
check(!('Authorization' in calls[0].options.headers) && !('authorization' in calls[0].options.headers), 'the browser must never attach a manual authorization header');
check(JSON.parse(calls[0].options.body).reason === REASON, 'only the audited reason may be sent in the body');
check(Object.keys(JSON.parse(calls[0].options.body)).length === 1, 'the request body must not carry a token, agent id or workspace override');
check(!calls.some((call) => isPublishOrMissionRoute(call.url)), 'granting authority must not call any publish, schedule or mission route');
check(granted.scopes.length === 3 && granted.scopes.includes('director:publish_handoff'), 'the confirmed scopes must be surfaced');
check(granted.agentId === agentId && granted.actor === 'operator-1', 'the confirmed identity and actor must be surfaced');
check(granted.audit?.['Audit event'] === 'audit-42' && granted.audit['Audit confirmed'] === 'true', 'returned audit fields must be surfaced when present');
check(/no real post|does not start a mission, schedule, publish or real post/i.test(renderToStaticMarkup(createElement(PublishHandoffConfirmation, {
  reason: REASON, onReasonChange: () => {}, onConfirm: () => {}, onCancel: () => {}, busy: false, reasonValid: true, workspaceId: WORKSPACE,
}))), 'the confirmation must state that no mission, schedule or real post is started');

// ─── Response verification: a 200 alone is never success ──────────────────
const verify = (payload) => verifyPublishHandoffGrant(payload, { workspaceId: WORKSPACE, agentId });
check((await verify(successPayload())).ok, 'the exact least-privilege grant contract must verify');
check(!(await verify(successPayload({ authority_added: false }))).ok, 'a response without authority_added must not verify');
check(!(await verify(successPayload({ publish_handoff_route_only: false }))).ok, 'a response without the route-only boundary must not verify');
check(!(await verify(successPayload({ unrestricted_execution_authority: true }))).ok, 'a response with unrestricted execution must not verify');
check(!(await verify(successPayload({ workspace_id: 'ws-other' }))).ok, 'a grant for another workspace must not verify');
check(!(await verify(successPayload({ agent_id: 'director-other' }))).ok, 'a grant for another agent must not verify');
check(!(await verify(successPayload({ granted_scopes: ['director:read', 'director:dispatch'] }))).ok, 'a response without the publish scope must not verify');
check(!(await verify(successPayload({ granted_scopes: [...successPayload().granted_scopes, 'director:admin'] }))).ok, 'a response with a broader scope must not verify');
check(!(await verify(successPayload({ status: 'suspended' }))).ok, 'a non-active identity must not verify');

mockFetch(200, successPayload({ authority_added: false }));
const unverified = await grantDirectorPublishHandoff({ reason: REASON, workspaceId: WORKSPACE });
check(unverified.state === 'verification_needed', 'an incomplete 200 response must produce a verification-needed state');
check(!/granted/i.test(unverified.message) || /not confirmed|unverified/i.test(unverified.message), 'the verification-needed message must not claim a grant');

// ─── Conflict, auth, config and availability handling ────────────────────
mockFetch(409, { detail: 'Publish-handoff scope is already declared; verify its live permission grant before retrying' });
const already = await grantDirectorPublishHandoff({ reason: REASON, workspaceId: WORKSPACE });
check(already.state === 'already_declared', 'an already-declared conflict must map to the verification state');
check(/verify/i.test(already.message), 'the already-declared state must instruct the operator to verify the live grant');

mockFetch(409, { detail: 'Director identity is not at an eligible least-privilege revision' });
const ineligible = await grantDirectorPublishHandoff({ reason: REASON, workspaceId: WORKSPACE });
check(ineligible.state === 'verification_needed', 'an ineligible identity conflict must map to verification needed');

useStore.setState({ workspaceId: WORKSPACE, operatorRole: 'owner', credentialStatus: 'active' });
mockFetch(401, { detail: 'unauthenticated' });
const expired = await grantDirectorPublishHandoff({ reason: REASON, workspaceId: WORKSPACE });
check(expired.state === 'session_expired', 'a 401 must map to session expired');
check(useStore.getState().credentialStatus === 'expired', 'a 401 must clear the local authenticated session state');

mockFetch(403, { detail: 'A verified human workspace operator is required' });
check((await grantDirectorPublishHandoff({ reason: REASON, workspaceId: WORKSPACE })).state === 'forbidden', 'a 403 must map to forbidden');

mockFetch(404, { detail: 'Director identity not found in this workspace' });
check((await grantDirectorPublishHandoff({ reason: REASON, workspaceId: WORKSPACE })).state === 'identity_missing', 'a 404 must map to a missing Director identity');

mockFetch(503, { detail: 'Director workload environment is not configured' });
check((await grantDirectorPublishHandoff({ reason: REASON, workspaceId: WORKSPACE })).state === 'configuration_missing', 'an unconfigured environment must map to configuration missing');

mockFetch(503, { detail: 'Director authority registry is unavailable' });
check((await grantDirectorPublishHandoff({ reason: REASON, workspaceId: WORKSPACE })).state === 'backend_unavailable', 'an unavailable registry must map to backend unavailable');

mockFetch(422, { detail: [{ loc: ['body', 'reason'], msg: 'String should have at least 8 characters' }] });
check((await grantDirectorPublishHandoff({ reason: REASON, workspaceId: WORKSPACE })).state === 'invalid_request', 'a validation rejection must map to invalid request');

const fallback = describePublishHandoffFailure(undefined, 'Network connection lost');
check(fallback.state === 'error' && !/granted/i.test(fallback.message), 'an unknown failure must never claim success');

// ─── Local validation and pure helpers ───────────────────────────────────
calls = [];
check(normalizePublishHandoffReason('   short  ') === null, 'a short reason must be rejected locally');
check(normalizePublishHandoffReason('x'.repeat(501)) === null, 'an over-long reason must be rejected locally');
check(normalizePublishHandoffReason(`  ${REASON}  `) === REASON, 'a valid reason must be trimmed');
const skipped = await grantDirectorPublishHandoff({ reason: 'short', workspaceId: WORKSPACE });
check(skipped.state === 'invalid_request' && calls.length === 0, 'an invalid reason must not send a request');
const noWorkspace = await grantDirectorPublishHandoff({ reason: REASON, workspaceId: '' });
check(noWorkspace.state === 'invalid_request' && calls.length === 0, 'a missing workspace must not send a request');
check(extractPublishHandoffAudit({ created_by: 'a' }) === null, 'non-audit fields must not be presented as audit confirmation');

// ─── Owner-only visibility and confirmation rendering ────────────────────
const renderView = (props) => renderToStaticMarkup(createElement(PublishHandoffAuthorityView, props));
const ownerHtml = renderView({ workspaceId: WORKSPACE, isOwner: true, sessionActive: true });
check(ownerHtml.includes('Grant Director Publish Handoff'), 'the owner must see the grant action');
check(ownerHtml.includes('director:publish_handoff'), 'the surface must name the exact scope');
check(ownerHtml.includes('POST /missions/{mission_id}/orchestration/publish/handoff'), 'the surface must name the single handoff route');
check(ownerHtml.includes('no permission to publish a real post'), 'the surface must deny publishing a real post');
check(ownerHtml.includes('no unrestricted execution'), 'the surface must deny unrestricted execution');
check(!ownerHtml.includes('Confirm Director publish-handoff grant'), 'the confirmation dialog must not render before an explicit click');
check(!ownerHtml.includes('role="alertdialog"'), 'no confirmation dialog may be open on first render');

const nonOwnerHtml = renderView({ workspaceId: WORKSPACE, isOwner: false, sessionActive: true });
check(!nonOwnerHtml.includes('Grant Director Publish Handoff'), 'a non-owner must not see the grant action');
check(nonOwnerHtml.includes('Owner role required'), 'a non-owner must see why the action is unavailable');

const expiredHtml = renderView({ workspaceId: WORKSPACE, isOwner: true, sessionActive: false });
check(!expiredHtml.includes('Grant Director Publish Handoff'), 'an inactive session must not see the grant action');
check(expiredHtml.includes('not currently active'), 'an inactive session must be told to sign in again');

const defaultPanelHtml = renderToStaticMarkup(createElement(DirectorPublishHandoffPanel));
check(!defaultPanelHtml.includes('Grant Director Publish Handoff'), 'the default connected panel must not expose the action without an owner session');

const confirmationHtml = renderToStaticMarkup(createElement(PublishHandoffConfirmation, {
  reason: REASON,
  onReasonChange: () => {},
  onConfirm: () => {},
  onCancel: () => {},
  busy: false,
  reasonValid: true,
  workspaceId: WORKSPACE,
}));
check(confirmationHtml.includes('role="alertdialog"'), 'the confirmation must be an explicit dialog');
check(confirmationHtml.includes('Confirm grant') && confirmationHtml.includes('Cancel'), 'the confirmation must require an explicit confirm or cancel');
check(confirmationHtml.includes('Exact scope added') && confirmationHtml.includes('director:publish_handoff'), 'the confirmation must state the exact scope');
check(confirmationHtml.includes('mission-bound Action Kernel handoff route'), 'the confirmation must state the mission-bound handoff limit');
check(confirmationHtml.includes('does not start a mission, schedule, publish or real post'), 'the confirmation must state that no publish is started');
check(confirmationHtml.includes('No key or session is created or replaced'), 'the confirmation must state that no key or session is created');
check(confirmationHtml.includes('minLength="8"') || confirmationHtml.includes('minlength="8"'), 'the confirmation must require an audited reason');

const blockedConfirmationHtml = renderToStaticMarkup(createElement(PublishHandoffConfirmation, {
  reason: 'short',
  onReasonChange: () => {},
  onConfirm: () => {},
  onCancel: () => {},
  busy: false,
  reasonValid: false,
  workspaceId: WORKSPACE,
}));
check(/<button[^>]*disabled=""[^>]*>[^<]*(<svg[\s\S]*?<\/svg>)?Confirm grant/.test(blockedConfirmationHtml), 'the confirm button must be disabled while the reason is invalid');

// ─── Static contract checks: no credentials, no raw JSON, no side effects ─
const panel = read('src/pages/Director/DirectorPublishHandoffPanel.tsx');
const flow = read('src/lib/directorPublishHandoff.ts');
const apiSource = read('src/lib/apiClient.ts');
const surface = read('src/pages/Director/WorkspaceAdmissionPolicyPanel.tsx');

check(apiSource.includes("grantDirectorPublishHandoffAuthority: (body: { reason: string }) => request(directorUrl('/workload/identities/director/publish-handoff-authority')"), 'the shared API client must own the authority route');
check(apiSource.includes("credentials: 'include'"), 'the shared API client must keep sending the session with requests');
check(surface.includes('<DirectorPublishHandoffPanel />'), 'the action must live inside the existing Director authority surface');
check(panel.includes("=== 'owner'"), 'the panel must gate the action on the owner role');
check(!/localStorage|sessionStorage|document\.cookie/.test(panel + flow), 'the grant must not persist or read credentials in browser storage');
check(!/Authorization|Bearer |api[_-]?key|access[_-]?token/i.test(panel + flow), 'the grant must not handle tokens or API keys');
check(!/JSON\.stringify\s*\(\s*(payload|data|outcome)/.test(panel), 'the surface must not expose raw JSON');
check(!/supabase|\.from\(|INSERT INTO|UPDATE .* SET/i.test(panel + flow), 'the surface must not perform direct database writes');
check(!/triggerBrandPost|createSchedule|dispatchGovernedCommand|publish\(/.test(panel + flow), 'the surface must not initiate a publish, schedule or governed command');
check((panel.match(/api\./g) || []).length === 0, 'the panel must reach the backend only through the dedicated grant flow');
check(/api\.grantDirectorPublishHandoffAuthority\(\{ reason \}\)/.test(flow), 'the grant flow must call the dedicated API client method with the reason only');
check(/if \(status === 401\)/.test(flow) && /status === 403/.test(flow) && /status === 409/.test(flow) && /status === 503/.test(flow), 'the flow must handle 401, 403, 409 and 503 explicitly');
check(!/\bfetch\s*\(/.test(panel + flow), 'the surface must not bypass the API client with raw fetch');

rmSync(TMP, { recursive: true, force: true });

const failed = checks.filter((entry) => !entry.passed);
if (failed.length) {
  console.error(`FAIL phase171 Director publish-handoff certification (${failed.length} failures)`);
  for (const entry of failed) console.error(`- ${entry.message}`);
  process.exit(1);
}
console.log(`PASS phase171 Director publish-handoff authority certification: ${checks.length} checks (transport, verification, errors, owner gate, confirmation, no publish side effects)`);
