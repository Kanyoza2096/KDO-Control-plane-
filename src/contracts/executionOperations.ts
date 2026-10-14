export type ExecutionState = 'OBSERVED' | 'DEGRADED' | 'UNAVAILABLE' | 'NOT_PROVEN';

export interface ExecutionOperationsSnapshot {
  schema: 'KDO.ExecutionOperationsSnapshot/v1';
  state: ExecutionState;
  actionIntents: Array<Record<string, unknown>>;
  outbox: Array<Record<string, unknown>>;
  workers: Array<Record<string, unknown>>;
  connectors: Array<Record<string, unknown>>;
  receipts: Array<Record<string, unknown>>;
  uncertain: Array<Record<string, unknown>>;
  reconciliation: Array<Record<string, unknown>>;
  failures: Array<Record<string, unknown>>;
  evidence: string[];
  unavailableAreas: string[];
  observedAt: string;
  sourceAuthority: 'backend_observation';
  sideEffects: false;
}

function array(v: unknown): Array<Record<string, unknown>> {
  return Array.isArray(v) ? v.filter(Boolean) as Array<Record<string, unknown>> : [];
}

export function buildExecutionOperationsSnapshot(sources: Record<string, any>): ExecutionOperationsSnapshot {
  const read = sources.readModel;
  const execution = sources.execution;
  const connectors = sources.connectors;
  const raw = execution?.execution ?? execution?.data ?? execution ?? {};
  const model = read?.sections?.execution?.data ?? read?.sources?.execution ?? read?.execution ?? {};

  const actionIntents = array(model.action_intents ?? raw.action_intents ?? raw.intents);
  const outbox = array(model.action_outbox ?? raw.action_outbox ?? raw.outbox);
  const workers = array(model.workers ?? raw.workers);
  const receipts = array(model.receipts ?? raw.receipts ?? raw.provider_receipts);
  const uncertain = array(model.uncertain_actions ?? raw.uncertain_actions);
  const reconciliation = array(model.reconciliation ?? raw.reconciliation ?? raw.reconciliation_queue);
  const failures = array(model.failures ?? raw.failures ?? raw.dead_letters);
  const connectorRows = array(connectors?.connectors ?? connectors?.data ?? connectors);

  const evidence: string[] = [];
  if (read) evidence.push('command-center/read-model');
  if (execution) evidence.push('runtime/execution');
  if (connectors) evidence.push('system/connectors');

  const unavailableAreas: string[] = [];
  if (!actionIntents.length) unavailableAreas.push('action intents');
  if (!outbox.length) unavailableAreas.push('action outbox');
  if (!workers.length) unavailableAreas.push('execution workers');
  if (!connectorRows.length) unavailableAreas.push('connectors');
  if (!receipts.length) unavailableAreas.push('provider receipts');
  if (!uncertain.length) unavailableAreas.push('uncertain actions');
  if (!reconciliation.length) unavailableAreas.push('reconciliation');

  const state: ExecutionState = !read && !execution && !connectors ? 'UNAVAILABLE' : raw?.healthy === false ? 'DEGRADED' : 'OBSERVED';
  const observedAt = read?.observedAt ?? read?.observed_at ?? execution?.observedAt ?? execution?.observed_at ?? connectors?.observedAt ?? connectors?.observed_at ?? 'UNKNOWN';
  return { schema: 'KDO.ExecutionOperationsSnapshot/v1', state, actionIntents, outbox, workers, connectors: connectorRows, receipts, uncertain, reconciliation, failures, evidence, unavailableAreas, observedAt, sourceAuthority: 'backend_observation', sideEffects: false };
}

export const EXECUTION_OPERATIONS_CONTRACT = {
  schema: 'KDO.ExecutionOperationsContract/v1',
  readEndpoints: ['GET /command-center/read-model', 'GET /runtime/workforce-execution', 'GET /system/connectors'],
  lifecycle: ['ACTION_INTENT', 'APPROVAL', 'OUTBOX', 'WORKER', 'CONNECTOR', 'PROVIDER_RECEIPT', 'RECONCILIATION', 'OUTCOME'],
  mutationBoundary: 'The Control Plane observes execution truth and does not create a second execution engine. Retry, reconcile, cancel or replay commands require canonical backend command contracts.',
  truthBoundary: 'REQUESTED ≠ QUEUED ≠ STARTED ≠ PROVIDER_CONFIRMED ≠ VERIFIED ≠ OUTCOME_ATTRIBUTED.',
} as const;
