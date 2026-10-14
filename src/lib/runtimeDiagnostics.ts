import { apiClient } from './apiClient';

export interface RuntimeProbe {
  method: 'GET';
  target: string;
  status: number;
  result: string;
  latencyMs: number;
  data: { kind: string; count?: number; keys?: string[] };
}

export interface RuntimeDiagnostics {
  schema: 'CommandCenterRuntimeDiagnostics/v1';
  generatedAt: string;
  workspaceId: string | null;
  summary: {
    probeCount: number;
    passed: number;
    failed: number;
    state: 'LIVE' | 'DEGRADED' | 'UNKNOWN';
    organismReachable: boolean;
    organismEndpointVerified: boolean;
  };
  probes: Record<string, RuntimeProbe>;
}

export async function getRuntimeDiagnostics(): Promise<RuntimeDiagnostics> {
  return apiClient.get('/command-center/diagnostics') as Promise<RuntimeDiagnostics>;
}
