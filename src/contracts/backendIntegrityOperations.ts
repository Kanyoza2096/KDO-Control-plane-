/**
 * V2.45 Backend Integrity & Platform Hardening contract.
 *
 * This is an observation contract. The Control Plane never manufactures a
 * green state when a backend contract is missing. A probe can only report
 * what the backend actually exposes.
 */
export type IntegrityStatus = 'HEALTHY' | 'DEGRADED' | 'UNAVAILABLE' | 'NOT_PROVEN';
export type ProbeStatus = 'PASS' | 'FAIL' | 'UNAVAILABLE' | 'NOT_PROVEN';

export interface BackendIntegrityProbe {
  id: string;
  name: string;
  endpoint: string;
  method: 'GET';
  status: ProbeStatus;
  latencyMs?: number;
  evidence: string[];
  blockers: string[];
  /** Backend-supplied observation timestamp only; never browser fetch time. */
  observedAt?: string;
}

export interface BackendIntegritySnapshot {
  schema: 'KDO.BackendIntegritySnapshot/v1';
  status: IntegrityStatus;
  probes: BackendIntegrityProbe[];
  passed: number;
  failed: number;
  unavailable: number;
  notProven: number;
  blockers: string[];
  observedAt: string;
  sourceAuthority: 'backend_observation';
  mutationAdmitted: false;
}

export const BACKEND_INTEGRITY_PROBES = [
  { id: 'health', name: 'System health', endpoint: '/system/health' },
  { id: 'deep-health', name: 'Deep health', endpoint: '/health/deep' },
  { id: 'read-model', name: 'Command Center read model', endpoint: '/command-center/read-model' },
  { id: 'commands', name: 'Control command registry', endpoint: '/commands' },
  { id: 'connectors', name: 'Connector health projection', endpoint: '/system/connectors' },
  { id: 'workforce-runtime', name: 'Workforce execution runtime', endpoint: '/runtime/workforce-execution' },
  { id: 'autonomous-bridge', name: 'Autonomous workforce bridge', endpoint: '/runtime/autonomous-workforce-bridge' },
] as const;

export function buildBackendIntegritySnapshot(results: BackendIntegrityProbe[]): BackendIntegritySnapshot {
  const passed = results.filter((x) => x.status === 'PASS').length;
  const failed = results.filter((x) => x.status === 'FAIL').length;
  const unavailable = results.filter((x) => x.status === 'UNAVAILABLE').length;
  const notProven = results.filter((x) => x.status === 'NOT_PROVEN').length;
  const blockers = Array.from(new Set(results.flatMap((x) => x.blockers)));
  const status: IntegrityStatus = failed > 0 ? 'DEGRADED' : unavailable > 0 || notProven > 0 ? 'NOT_PROVEN' : 'HEALTHY';
  return {
    schema: 'KDO.BackendIntegritySnapshot/v1',
    status,
    probes: results,
    passed,
    failed,
    unavailable,
    notProven,
    blockers,
    observedAt: results.map((x) => (x as BackendIntegrityProbe & { observedAt?: string }).observedAt).find(Boolean) ?? 'UNKNOWN',
    sourceAuthority: 'backend_observation',
    mutationAdmitted: false,
  };
}

export const BACKEND_INTEGRITY_CONTRACT = {
  schema: 'KDO.BackendIntegrityOperationsContract/v1',
  boundary: 'Backend integrity is proven by authoritative runtime observation and contract evidence; UI presence never establishes health.',
  mutationState: 'NOT_ADMITTED',
  requiredEvidence: [
    'endpoint availability',
    'authoritative response',
    'latency observation',
    'error classification',
    'runtime contract alignment',
  ],
  safetyRules: [
    'read-only probes only',
    'no provider side effects',
    'no customer exposure mutation',
    'no certification inference from a single green probe',
  ],
} as const;
