/**
 * Frontend contract for the engineering follow-up message route defined by
 * Kanyoza2096/AI-Automation-Platform PR #706. That backend PR is not merged or
 * deployed as of this build, so the composer probes the route through the
 * authenticated KCPG gateway and degrades to a clearly labelled browser-only
 * note when the gateway does not expose it. No live delivery is claimed.
 */
export const ENGINEERING_TASK_MESSAGES_ROUTE_TEMPLATE = '/engineering/console/tasks/{task_id}/messages';
export const ENGINEERING_TASK_MESSAGES_GATEWAY_PATH_TEMPLATE = `/api/v1${ENGINEERING_TASK_MESSAGES_ROUTE_TEMPLATE}`;

export const ENGINEERING_TASK_MESSAGES_SUCCESS_STATUS = 202;
export const ENGINEERING_TASK_MESSAGES_EXPECTED_ERRORS = [401, 403, 404, 409, 422, 429, 502, 503] as const;
export const ENGINEERING_TASK_MESSAGES_DELIVERY_STATES = [
  'recorded_pending_consumer',
  'queued',
  'dispatched',
  'dispatch_failed',
] as const;

export const ENGINEERING_TASK_MESSAGES_DEPENDENCY = 'Requires Kanyoza2096/AI-Automation-Platform PR #706: POST /api/v1/engineering/console/tasks/{task_id}/messages returning 202 with message_id, correlation_id, sequence_no, replayed and delivery.status. The PR is not merged or deployed as of this build, so this UI does not claim live end-to-end delivery.';

export const ENGINEERING_TASK_MESSAGES_UNAVAILABLE_MESSAGE = 'The engineering console did not expose the follow-up message route. Backend PR #706 must be merged and deployed before a message can reach an engineering agent. This note stays in your browser only; it was not sent to the backend or an agent.';

export interface EngineeringTaskMessagePayload {
  message: string;
  idempotency_key: string;
}

export interface EngineeringTaskMessageContract {
  method: 'POST';
  gatewayPathTemplate: string;
  routeTemplate: string;
  requiredHeaders: readonly string[];
  bodyFields: readonly string[];
  successStatus: number;
  expectedErrors: readonly number[];
  deliveryStates: readonly string[];
  browserPolicy: string;
  dependency: string;
}

export const ENGINEERING_TASK_MESSAGE_CONTRACT: EngineeringTaskMessageContract = {
  method: 'POST',
  gatewayPathTemplate: ENGINEERING_TASK_MESSAGES_GATEWAY_PATH_TEMPLATE,
  routeTemplate: ENGINEERING_TASK_MESSAGES_ROUTE_TEMPLATE,
  requiredHeaders: ['Cookie session', 'X-Workspace-ID', 'X-Correlation-ID'],
  bodyFields: ['message', 'idempotency_key?'],
  successStatus: ENGINEERING_TASK_MESSAGES_SUCCESS_STATUS,
  expectedErrors: ENGINEERING_TASK_MESSAGES_EXPECTED_ERRORS,
  deliveryStates: ENGINEERING_TASK_MESSAGES_DELIVERY_STATES,
  browserPolicy: 'gateway-only; no direct backend origin; no browser-side bypass',
  dependency: ENGINEERING_TASK_MESSAGES_DEPENDENCY,
};
