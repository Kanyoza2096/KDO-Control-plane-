import type { EngineeringTaskMessagePayload } from '../../lib/engineeringFollowUpContract';
import type { WorkspaceTone } from './workspaceModel';

type AnyRecord = Record<string, unknown>;

export type FollowUpDeliveryStatus =
  | 'recorded_pending_consumer'
  | 'queued'
  | 'dispatched'
  | 'dispatch_failed'
  | 'unknown';

export interface FollowUpDelivery {
  messageId: string | null;
  correlationId: string | null;
  sequenceNo: number | null;
  replayed: boolean;
  status: FollowUpDeliveryStatus;
  retryable: boolean;
  agentDispatched: boolean | null;
  consumerIntegration: string | null;
  approvalTriggered: boolean | null;
  executionStarted: boolean | null;
}

export interface FollowUpDeliveryMessage {
  label: string;
  text: string;
  tone: WorkspaceTone;
}

export type FollowUpFailureKind = 'route_unavailable' | 'retryable' | 'rejected';

export const FOLLOW_UP_MESSAGE_MAX_LENGTH = 12000;

const DELIVERY_STATUSES: readonly FollowUpDeliveryStatus[] = [
  'recorded_pending_consumer',
  'queued',
  'dispatched',
  'dispatch_failed',
];

function record(value: unknown): AnyRecord {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as AnyRecord : {};
}

function readPath(root: unknown, path: string): unknown {
  let current: unknown = root;
  for (const segment of path.split('.')) {
    if (!current || typeof current !== 'object' || Array.isArray(current)) return undefined;
    current = (current as AnyRecord)[segment];
  }
  return current;
}

function readText(root: unknown, paths: readonly string[]): string | null {
  for (const path of paths) {
    const value = readPath(root, path);
    if (typeof value === 'string' && value.trim()) return value.trim();
    if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  }
  return null;
}

function readBoolean(root: unknown, paths: readonly string[]): boolean | null {
  for (const path of paths) {
    const value = readPath(root, path);
    if (typeof value === 'boolean') return value;
    if (value === 'true') return true;
    if (value === 'false') return false;
  }
  return null;
}

function unwrapEnvelope(value: unknown): unknown {
  const body = record(value);
  const inner = record(body.data);
  const innerInner = record(inner.data);
  if (Object.keys(innerInner).length) return innerInner;
  if (Object.keys(inner).length) return inner;
  return body;
}

function normalizeStatus(value: string | null): FollowUpDeliveryStatus {
  const key = (value ?? '').toLowerCase().replace(/[\s.-]+/g, '_');
  return (DELIVERY_STATUSES as readonly string[]).includes(key) ? key as FollowUpDeliveryStatus : 'unknown';
}

/**
 * Parse the 202 body of POST /engineering/console/tasks/{task_id}/messages.
 * Only fields the backend actually returns are surfaced; nothing is inferred
 * into a stronger delivery claim than the reported status.
 */
export function parseFollowUpDelivery(payload: unknown): FollowUpDelivery {
  const body = unwrapEnvelope(payload);
  const sequence = readText(body, ['sequence_no', 'delivery.sequence_no', 'sequence']);
  const sequenceNo = sequence !== null && Number.isInteger(Number(sequence)) ? Number(sequence) : null;
  return {
    messageId: readText(body, ['message_id', 'delivery.message_id', 'result.message_id']),
    correlationId: readText(body, ['correlation_id', 'delivery.correlation_id', 'correlationId']),
    sequenceNo,
    replayed: readBoolean(body, ['replayed', 'delivery.replayed']) === true,
    status: normalizeStatus(readText(body, ['delivery.status', 'delivery_status', 'status'])),
    retryable: readBoolean(body, ['delivery.retryable', 'retryable']) === true,
    agentDispatched: readBoolean(body, ['agent_dispatched', 'delivery.agent_dispatched', 'agentDispatched']),
    consumerIntegration: readText(body, ['consumer_integration', 'delivery.consumer_integration', 'consumerIntegration', 'consumer_integration.name', 'consumer_integration.id']),
    approvalTriggered: readBoolean(body, ['approval_triggered', 'delivery.approval_triggered', 'approvalTriggered']),
    executionStarted: readBoolean(body, ['execution_started', 'delivery.execution_started', 'executionStarted']),
  };
}

function safetyNote(delivery: FollowUpDelivery): string {
  if (delivery.approvalTriggered === true || delivery.executionStarted === true) {
    return ' The backend reported approval_triggered or execution_started for this message; verify the task evidence. This conversation did not request either.';
  }
  if (delivery.approvalTriggered === false && delivery.executionStarted === false) {
    return ' The backend reports approval_triggered=false and execution_started=false.';
  }
  return ' The backend did not report approval or execution flags for this message, so that remains unconfirmed.';
}

export function describeFollowUpDelivery(delivery: FollowUpDelivery): FollowUpDeliveryMessage {
  const id = delivery.messageId ? `message ${delivery.messageId}` : 'the message';
  const replay = delivery.replayed
    ? 'The backend reported this as a replay of the same idempotency key, so no duplicate was created. '
    : '';
  const safety = safetyNote(delivery);
  const correlation = delivery.correlationId ? ` Correlation ${delivery.correlationId}.` : '';

  if (delivery.status === 'recorded_pending_consumer') {
    return {
      label: 'Follow-up saved — no agent consumer',
      tone: 'warning',
      text: `${replay}The backend recorded ${id} as a durable task message with status recorded_pending_consumer. No engineering agent consumer has picked it up, so it has not been delivered to an agent and no work has started.${correlation}${safety}`,
    };
  }
  if (delivery.status === 'queued') {
    return {
      label: 'Follow-up queued',
      tone: 'warning',
      text: `${replay}The backend recorded ${id} and queued it for an engineering agent with status queued. It has not been dispatched yet.${correlation}${safety}`,
    };
  }
  if (delivery.status === 'dispatched') {
    const dispatch = delivery.agentDispatched === true
      ? ' and reports agent_dispatched=true'
      : delivery.agentDispatched === false
        ? ', but agent_dispatched=false, so agent delivery is not confirmed'
        : '; agent dispatch was not reported';
    const consumer = delivery.consumerIntegration ? ` Consumer integration: ${delivery.consumerIntegration}.` : '';
    return {
      label: 'Follow-up dispatched',
      tone: delivery.agentDispatched === false ? 'warning' : 'success',
      text: `${replay}The backend recorded ${id} and reports status dispatched${dispatch}.${consumer}${correlation}${safety}`,
    };
  }
  if (delivery.status === 'dispatch_failed') {
    return {
      label: 'Follow-up saved — dispatch failed',
      tone: 'danger',
      text: `${replay}The backend recorded ${id} but reports dispatch_failed${delivery.retryable ? '. It reports the failure as retryable; retry with the same idempotency key to avoid a duplicate' : ' and does not report it as retryable'}.${correlation}${safety}`,
    };
  }
  return {
    label: 'Follow-up accepted — delivery unconfirmed',
    tone: 'warning',
    text: `${replay}The backend accepted ${id} but did not report a recognized delivery state. Treat it as recorded, not delivered to an agent.${correlation}${safety}`,
  };
}

export type FollowUpPayloadResult =
  | { ok: true; payload: EngineeringTaskMessagePayload }
  | { ok: false; error: string };

export function buildFollowUpMessagePayload(input: { message: string; idempotencyKey: string }): FollowUpPayloadResult {
  const message = typeof input.message === 'string' ? input.message.trim() : '';
  if (!message) return { ok: false, error: 'Enter a follow-up message before sending.' };
  if (message.length > FOLLOW_UP_MESSAGE_MAX_LENGTH) {
    return { ok: false, error: `Follow-up messages are limited to ${FOLLOW_UP_MESSAGE_MAX_LENGTH} characters.` };
  }
  const idempotencyKey = typeof input.idempotencyKey === 'string' ? input.idempotencyKey.trim() : '';
  if (!idempotencyKey) {
    return { ok: false, error: 'A stable idempotency key is required to send this message.' };
  }
  return { ok: true, payload: { message, idempotency_key: idempotencyKey } };
}

/**
 * Reuse the key of an unresolved send of the same task and message so a manual
 * retry cannot create a duplicate. A different message always gets a new key.
 */
export function nextFollowUpIdempotencyKey(input: {
  taskId: string;
  message: string;
  pending: { taskId: string; message: string; key: string } | null;
  createKey: () => string;
}): string {
  const pending = input.pending;
  if (pending && pending.taskId === input.taskId && pending.message === input.message.trim()) return pending.key;
  return input.createKey();
}

/**
 * 404/405/501 mean the route itself is missing; 404 only means that when the
 * task still exists. Network failures, 429 and 5xx are retryable with the same
 * idempotency key. Everything else is a definitive rejection.
 */
export function classifyFollowUpFailure(status: number | null, context?: { taskExists?: boolean | null }): FollowUpFailureKind {
  if (status === 405 || status === 501) return 'route_unavailable';
  if (status === 404) return context?.taskExists === true ? 'route_unavailable' : 'rejected';
  if (status === null || status === 429 || status >= 500) return 'retryable';
  return 'rejected';
}
