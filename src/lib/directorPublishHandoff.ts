/**
 * Owner-only grant of the single Director publish-handoff route.
 *
 * The browser only forwards the operator's existing authenticated KCPG session
 * to the backend authority endpoint. The Director identity, the exact scope set
 * and the audit record are all derived and enforced server-side.
 */
import { api } from './apiClient';
import { deriveDirectorAgentId } from './directorWorkloadKeyStore';

export const PUBLISH_HANDOFF_SCOPE = 'director:publish_handoff';
export const PUBLISH_HANDOFF_ROUTE = 'POST /missions/{mission_id}/orchestration/publish/handoff';
export const PUBLISH_HANDOFF_REASON_MIN = 8;
export const PUBLISH_HANDOFF_REASON_MAX = 500;

const REQUIRED_SCOPES = ['director:read', 'director:dispatch'];
const ALLOWED_SCOPES = ['director:read', 'director:dispatch', 'director:swarm', PUBLISH_HANDOFF_SCOPE];

const AUDIT_FIELDS: Array<[string, string]> = [
  ['audit_event', 'Audit event'],
  ['audit_id', 'Audit ID'],
  ['event_id', 'Event ID'],
  ['audit_confirmed', 'Audit confirmed'],
  ['recorded_at', 'Audit recorded at'],
];

export type PublishHandoffGrantState =
  | 'granted'
  | 'already_declared'
  | 'verification_needed'
  | 'session_expired'
  | 'forbidden'
  | 'identity_missing'
  | 'configuration_missing'
  | 'backend_unavailable'
  | 'invalid_request'
  | 'error';

export type PublishHandoffGrantOutcome = {
  state: PublishHandoffGrantState;
  message: string;
  scopes: string[];
  agentId: string | null;
  actor: string | null;
  audit: Record<string, string> | null;
};

function emptyOutcome(state: PublishHandoffGrantState, message: string): PublishHandoffGrantOutcome {
  return { state, message, scopes: [], agentId: null, actor: null, audit: null };
}

function unwrap(value: any): any {
  return value?.data?.data ?? value?.data ?? value;
}

/** Trim and validate the audited reason against the backend body contract. */
export function normalizePublishHandoffReason(reason: unknown): string | null {
  if (typeof reason !== 'string') return null;
  const trimmed = reason.trim();
  if (trimmed.length < PUBLISH_HANDOFF_REASON_MIN || trimmed.length > PUBLISH_HANDOFF_REASON_MAX) return null;
  return trimmed;
}

export function extractPublishHandoffAudit(payload: any): Record<string, string> | null {
  if (!payload || typeof payload !== 'object') return null;
  const audit: Record<string, string> = {};
  for (const [key, label] of AUDIT_FIELDS) {
    const value = payload[key];
    if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
      audit[label] = String(value);
    }
  }
  return Object.keys(audit).length ? audit : null;
}

/**
 * Accept a grant response only when every least-privilege guardrail is present.
 * A 200 response that omits them is treated as unverified, never as success.
 */
export async function verifyPublishHandoffGrant(
  payload: any,
  expected: { workspaceId: string; agentId: string },
): Promise<{ ok: boolean; problem: string | null }> {
  const data = unwrap(payload);
  if (!data || typeof data !== 'object') {
    return { ok: false, problem: 'The backend did not return a grant record.' };
  }
  if (data.workspace_id !== expected.workspaceId) {
    return { ok: false, problem: 'The grant was not confirmed for the active workspace.' };
  }
  if (data.agent_id !== expected.agentId) {
    return { ok: false, problem: 'The grant did not target the workspace Director identity.' };
  }
  if (data.status !== 'active') {
    return { ok: false, problem: 'The Director identity is not reported active after the grant.' };
  }
  const scopes = Array.isArray(data.granted_scopes) ? data.granted_scopes : [];
  const unique = new Set(scopes);
  if (unique.size !== scopes.length || scopes.some((scope: unknown) => typeof scope !== 'string' || !ALLOWED_SCOPES.includes(scope))) {
    return { ok: false, problem: 'The granted scope set is outside the Director least-privilege contract.' };
  }
  if (!REQUIRED_SCOPES.every((scope) => unique.has(scope)) || !unique.has(PUBLISH_HANDOFF_SCOPE)) {
    return { ok: false, problem: 'The confirmed scope set does not contain exactly the publish-handoff addition.' };
  }
  if (data.authority_added !== true) {
    return { ok: false, problem: 'The backend did not confirm that authority was added.' };
  }
  if (data.publish_handoff_route_only !== true || data.swarm_scope_is_not_publish_authority !== true) {
    return { ok: false, problem: 'The backend did not confirm the route-only publish-handoff boundary.' };
  }
  if (data.unrestricted_execution_authority !== false) {
    return { ok: false, problem: 'The backend did not deny unrestricted execution authority.' };
  }
  return { ok: true, problem: null };
}

/** Map a transport failure onto an explicit, non-success UI state. */
export function describePublishHandoffFailure(status: number | undefined, detail: string | undefined): PublishHandoffGrantOutcome {
  const message = typeof detail === 'string' && detail.trim() ? detail.trim().slice(0, 300) : null;
  if (status === 401) {
    return emptyOutcome('session_expired', 'The workspace session is no longer authenticated. Sign in again; no grant was attempted.');
  }
  if (status === 403) {
    return emptyOutcome('forbidden', 'This session is not authorized for the Director authority endpoint. A verified human workspace owner session is required; no grant was applied.');
  }
  if (status === 404) {
    return emptyOutcome('identity_missing', 'No Director identity exists in this workspace. Provision the workspace Director identity first; no scope was granted.');
  }
  if (status === 409) {
    if (message && /already declared/i.test(message)) {
      return emptyOutcome('already_declared', 'The Director identity already declares the publish-handoff scope. This surface cannot read the live permission grant, so verify it in the Director identity registry before relying on it.');
    }
    return emptyOutcome('verification_needed', `The backend rejected the grant as ineligible for the current identity revision${message ? `: ${message}` : '.'} Verify the Director identity state; nothing was reported as granted.`);
  }
  if (status === 503) {
    if (message && /not configured/i.test(message)) {
      return emptyOutcome('configuration_missing', 'The Director workload environment is not configured on the backend. No grant was applied.');
    }
    return emptyOutcome('backend_unavailable', `The Director authority registry is unavailable${message ? `: ${message}` : '.'} No grant was confirmed.`);
  }
  if (status === 400 || status === 422) {
    return emptyOutcome('invalid_request', `The backend rejected the request${message ? `: ${message}` : '.'} No grant was applied.`);
  }
  return emptyOutcome('error', `The publish-handoff grant could not be confirmed${message ? `: ${message}` : '.'} No success is assumed.`);
}

export async function grantDirectorPublishHandoff(input: {
  reason: string;
  workspaceId: string;
}): Promise<PublishHandoffGrantOutcome> {
  const reason = normalizePublishHandoffReason(input.reason);
  if (!reason) {
    return emptyOutcome('invalid_request', `Provide an audit reason between ${PUBLISH_HANDOFF_REASON_MIN} and ${PUBLISH_HANDOFF_REASON_MAX} characters. No request was sent.`);
  }
  if (!input.workspaceId) {
    return emptyOutcome('invalid_request', 'A workspace context is required before requesting Director authority. No request was sent.');
  }

  let payload: any;
  try {
    payload = await api.grantDirectorPublishHandoffAuthority({ reason });
  } catch (error: any) {
    return describePublishHandoffFailure(
      typeof error?.status === 'number' ? error.status : undefined,
      typeof error?.message === 'string' ? error.message : undefined,
    );
  }

  const expectedAgentId = await deriveDirectorAgentId(input.workspaceId);
  const verification = await verifyPublishHandoffGrant(payload, { workspaceId: input.workspaceId, agentId: expectedAgentId });
  const data = unwrap(payload);
  if (!verification.ok) {
    return emptyOutcome('verification_needed', `${verification.problem} Treat the authority as unverified until the Director identity registry is checked.`);
  }

  return {
    state: 'granted',
    message: 'The backend confirmed the publish-handoff scope on the existing workspace Director identity. It is limited to the single mission-bound Action Kernel handoff route.',
    scopes: [...data.granted_scopes],
    agentId: data.agent_id,
    actor: typeof data.created_by === 'string' ? data.created_by : null,
    audit: extractPublishHandoffAudit(data),
  };
}
