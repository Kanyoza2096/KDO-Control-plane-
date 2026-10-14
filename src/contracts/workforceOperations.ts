export type WorkforceOperationalState = 'OBSERVED' | 'HEALTHY' | 'DEGRADED' | 'UNAVAILABLE' | 'NOT_PROVEN';

export interface WorkforceOperationsSnapshot {
  schema: 'KDO.WorkforceOperationsSnapshot/v1';
  state: WorkforceOperationalState;
  execution: Record<string, unknown> | null;
  bridge: Record<string, unknown> | null;
  readModel: Record<string, unknown> | null;
  activeRuns: number | null;
  bootVerified: boolean | null;
  canonicalExecution: boolean | null;
  parallelExecutionPlane: boolean | null;
  authorityGranted: boolean | null;
  certification: string;
  layers: Array<Record<string, unknown>>;
  evidence: string[];
  unavailableAreas: string[];
  observedAt: string;
  authority: 'backend_observation';
  sideEffects: false;
}

function numberOrNull(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function boolOrNull(value: unknown): boolean | null {
  return typeof value === 'boolean' ? value : null;
}

export function buildWorkforceOperationsSnapshot(
  execution: any,
  bridge: any,
  readModel: any,
): WorkforceOperationsSnapshot {
  const workforce = readModel?.sections?.workforce?.data ?? readModel?.sources?.workforce ?? readModel?.workforce ?? {};
  const layersRaw = workforce?.layers ?? workforce?.runtime?.layers ?? [];
  const layers = Array.isArray(layersRaw) ? layersRaw.filter((x) => x && typeof x === 'object') : [];
  const activeRuns = numberOrNull(
    workforce?.active_runs ?? workforce?.activeRuns ?? workforce?.running ?? execution?.active_runs ?? execution?.activeRuns,
  );
  const bootVerified = boolOrNull(workforce?.boot_verified ?? workforce?.bootVerified);
  const canonicalExecution = boolOrNull(execution?.canonical);
  const parallelExecutionPlane = boolOrNull(
    execution?.parallel_execution_plane ?? execution?.parallel_executor,
  );
  const authorityGranted = boolOrNull(
    bridge?.authority_granted_by_bridge ?? bridge?.execution_requested_by_bridge,
  );
  const certification = String(execution?.certification ?? workforce?.certification ?? 'NOT_PROVEN');

  const evidence: string[] = [];
  if (execution) evidence.push('runtime/workforce-execution');
  if (bridge) evidence.push('runtime/autonomous-workforce-bridge');
  if (readModel) evidence.push('command-center/read-model');
  if (canonicalExecution === true) evidence.push('canonical workforce execution observed');
  if (bootVerified === true) evidence.push('workforce boot verification observed');

  const unavailableAreas: string[] = [];
  if (!Array.isArray(workforce?.workers) && !Array.isArray(workforce?.worker_roster)) unavailableAreas.push('worker roster');
  if (!Array.isArray(workforce?.delegations)) unavailableAreas.push('delegation graph');
  if (!Array.isArray(workforce?.plans)) unavailableAreas.push('plans');
  if (!Array.isArray(workforce?.decisions)) unavailableAreas.push('decisions');
  if (!Array.isArray(workforce?.budgets)) unavailableAreas.push('budgets');

  const state: WorkforceOperationalState = !execution && !bridge && !readModel
    ? 'UNAVAILABLE'
    : execution?.healthy === false || workforce?.healthy === false
      ? 'DEGRADED'
      : execution || bridge || readModel
        ? 'OBSERVED'
        : 'NOT_PROVEN';

  return {
    schema: 'KDO.WorkforceOperationsSnapshot/v1',
    state,
    execution: execution ?? null,
    bridge: bridge ?? null,
    readModel: readModel ?? null,
    activeRuns,
    bootVerified,
    canonicalExecution,
    parallelExecutionPlane,
    authorityGranted,
    certification,
    layers,
    evidence,
    unavailableAreas,
    observedAt: readModel?.observedAt ?? readModel?.observed_at ?? execution?.observedAt ?? execution?.observed_at ?? bridge?.observedAt ?? bridge?.observed_at ?? 'UNKNOWN',
    authority: 'backend_observation',
    sideEffects: false,
  };
}
