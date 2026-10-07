/**
 * V2.37 Capability Test Lab contracts.
 *
 * The first lab wave intentionally contains read-only proof probes. A probe may
 * observe the real backend, but it must not imply that a destructive capability
 * has been executed. Mutation scenarios are admitted only when their backend
 * execution contract and approval boundary are explicitly registered.
 */
export type TestProbeStatus = 'PASS' | 'FAIL' | 'UNAVAILABLE' | 'INCONCLUSIVE';

export type TestScenario = {
  id: string;
  name: string;
  capabilityDomain: string;
  purpose: string;
  endpoint: string;
  method: 'GET';
  expected: string;
  evidence: string[];
  mutation: false;
};

export type TestProbeResult = {
  scenarioId: string;
  status: TestProbeStatus;
  observedAt: string;
  latencyMs: number;
  endpoint: string;
  evidence: string[];
  expected: string;
  actual: string;
  error?: string;
  authority: 'backend_observation';
  sideEffect: false;
};

export const TEST_SCENARIOS: TestScenario[] = [
  {
    id: 'system.command-center.situation',
    name: 'Command Center Situation',
    capabilityDomain: 'system',
    purpose: 'Verify that the authoritative command-center situation can be observed.',
    endpoint: '/command-center/situation',
    method: 'GET',
    expected: 'Backend returns a CommandCenterSituation with source health and generation timestamp.',
    evidence: ['schema', 'state', 'source summary', 'generatedAt'],
    mutation: false,
  },
  {
    id: 'system.command-registry',
    name: 'Runtime Command Registry',
    capabilityDomain: 'capabilities',
    purpose: 'Verify that the runtime command registry is reachable.',
    endpoint: '/commands',
    method: 'GET',
    expected: 'Backend returns a non-error command registry.',
    evidence: ['command count', 'runtime response'],
    mutation: false,
  },
  {
    id: 'system.health',
    name: 'System Health',
    capabilityDomain: 'system',
    purpose: 'Observe current platform health without changing state.',
    endpoint: '/system/health',
    method: 'GET',
    expected: 'Backend returns a health payload.',
    evidence: ['health payload'],
    mutation: false,
  },
  {
    id: 'system.connectors',
    name: 'Connector Inventory',
    capabilityDomain: 'connectors',
    purpose: 'Observe connector configuration and health boundary.',
    endpoint: '/system/connectors',
    method: 'GET',
    expected: 'Backend returns connector state or an explicit unavailable state.',
    evidence: ['connector payload'],
    mutation: false,
  },
  {
    id: 'workforce.execution-runtime',
    name: 'Workforce Execution Runtime',
    capabilityDomain: 'workforce',
    purpose: 'Observe the durable workforce execution runtime.',
    endpoint: '/runtime/workforce-execution',
    method: 'GET',
    expected: 'Backend returns workforce runtime status.',
    evidence: ['runtime status'],
    mutation: false,
  },
  {
    id: 'workforce.autonomous-bridge',
    name: 'Autonomous Workforce Bridge',
    capabilityDomain: 'workforce',
    purpose: 'Verify the autonomous-loop workforce bridge boundary.',
    endpoint: '/runtime/autonomous-workforce-bridge',
    method: 'GET',
    expected: 'Backend returns bridge status; unavailable must remain explicit.',
    evidence: ['bridge status'],
    mutation: false,
  },
  {
    id: 'system.deep-health',
    name: 'Deep Health',
    capabilityDomain: 'system',
    purpose: 'Observe deeper platform readiness without executing mutations.',
    endpoint: '/health/deep',
    method: 'GET',
    expected: 'Backend returns deep health information.',
    evidence: ['deep health payload'],
    mutation: false,
  },
];
