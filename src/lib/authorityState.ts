/**
 * Canonical browser-side authority state machine.
 * Connectivity is never treated as authorization, and telemetry is never
 * treated as organism health unless an authoritative health sample exists.
 */
export type AuthorityState =
  | 'UNKNOWN'
  | 'CONNECTING'
  | 'CONNECTED'
  | 'AUTHENTICATED'
  | 'AUTHORIZED'
  | 'OBSERVING'
  | 'VERIFIED';

export type OperationalPosture = 'UNKNOWN' | 'HEALTHY' | 'DEGRADED' | 'SICK' | 'UNREACHABLE';

/** Dispatch readiness is separate from owner authority and organism posture. */
export type DispatchReadiness = 'READY' | 'BLOCKED_AUTHORITY' | 'BLOCKED_TRANSPORT';

export type AuthorityFailure =
  | 'AUTH_FAILED'
  | 'WORKSPACE_UNAUTHORIZED'
  | 'TELEMETRY_STALE'
  | 'ORGANISM_UNREACHABLE'
  | 'KCPG_UNREACHABLE';

export interface AuthoritySnapshot {
  state: AuthorityState;
  failure: AuthorityFailure | null;
  rest: 'unknown' | 'healthy' | 'failed';
  realtime: 'unknown' | 'connected' | 'disconnected';
  authenticated: boolean;
  authorized: boolean;
  organism: 'unknown' | 'healthy' | 'unreachable';
  operationalPosture: OperationalPosture;
  telemetry: 'unknown' | 'fresh' | 'stale';
  commandReady: boolean;
  dispatchReadiness: DispatchReadiness;
  commandAuthority: 'UNAUTHORIZED' | 'AUTHORIZED';
  updatedAt: string;
}

export const INITIAL_AUTHORITY_SNAPSHOT: AuthoritySnapshot = {
  state: 'UNKNOWN',
  failure: null,
  rest: 'unknown',
  realtime: 'unknown',
  authenticated: false,
  authorized: false,
  organism: 'unknown',
  operationalPosture: 'UNKNOWN',
  telemetry: 'unknown',
  commandReady: false,
  dispatchReadiness: 'BLOCKED_AUTHORITY',
  commandAuthority: 'UNAUTHORIZED',
  updatedAt: new Date(0).toISOString(),
};

export function deriveAuthorityState(input: Partial<AuthoritySnapshot>): AuthoritySnapshot {
  const s = { ...INITIAL_AUTHORITY_SNAPSHOT, ...input };
  let state: AuthorityState = 'UNKNOWN';
  let failure: AuthorityFailure | null = null;

  // Authority and operational posture are intentionally independent.
  // Ownership/workspace authorization does not disappear because the organism is sick.
  if (s.rest === 'failed') {
    state = 'CONNECTING';
    failure = 'KCPG_UNREACHABLE';
  } else if (s.authenticated === false && s.rest === 'healthy') {
    state = 'CONNECTED';
  } else if (s.authenticated && !s.authorized) {
    state = 'AUTHENTICATED';
    failure = 'WORKSPACE_UNAUTHORIZED';
  } else if (s.authorized) {
    state = 'AUTHORIZED';
    if (s.telemetry === 'stale') failure = 'TELEMETRY_STALE';
    else if (s.organism === 'unreachable') failure = 'ORGANISM_UNREACHABLE';
  }

  const operationalPosture: OperationalPosture =
    s.organism === 'healthy' && s.telemetry === 'fresh' ? 'HEALTHY' :
    s.organism === 'unreachable' ? 'UNREACHABLE' :
    s.telemetry === 'stale' ? 'DEGRADED' :
    s.organism === 'unknown' ? 'UNKNOWN' : 'DEGRADED';

  return {
    ...s,
    state,
    failure,
    operationalPosture,
    // Owner authority is derived only from authoritative authorization evidence.
    // Organism health/telemetry never revoke that authority. Dispatch readiness is a
    // separate operational gate: authority plus reachable KCPG REST are both required.
    // This keeps AUTHORIZED distinct from READY_TO_DISPATCH during transport failures.
    commandReady: s.authorized && s.rest === 'healthy',
    dispatchReadiness: !s.authorized ? 'BLOCKED_AUTHORITY' : s.rest !== 'healthy' ? 'BLOCKED_TRANSPORT' : 'READY',
    commandAuthority: s.authorized ? 'AUTHORIZED' : 'UNAUTHORIZED',
    updatedAt: new Date().toISOString(),
  };
}


export const AUTHORITY_POSTURE_TEST_VECTORS = [
  { name: 'owner-healthy', authorized: true, telemetry: 'fresh' as const, organism: 'healthy' as const, expectedAuthority: 'AUTHORIZED' as const, expectedPosture: 'HEALTHY' as const },
  { name: 'owner-sick', authorized: true, telemetry: 'fresh' as const, organism: 'unknown' as const, expectedAuthority: 'AUTHORIZED' as const, expectedPosture: 'UNKNOWN' as const },
  { name: 'owner-unreachable', authorized: true, telemetry: 'fresh' as const, organism: 'unreachable' as const, expectedAuthority: 'AUTHORIZED' as const, expectedPosture: 'UNREACHABLE' as const },
  { name: 'owner-stale', authorized: true, telemetry: 'stale' as const, organism: 'unknown' as const, expectedAuthority: 'AUTHORIZED' as const, expectedPosture: 'DEGRADED' as const },
];
