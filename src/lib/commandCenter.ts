import { api } from './apiClient';

export type CommandCenterSource<T = unknown> = {
  ok: boolean;
  status: number;
  state: string;
  path: string;
  latencyMs: number;
  data: T | null;
  error?: string;
  dataClass: 'OBSERVED' | 'DERIVED' | 'UNAVAILABLE';
  authority: string;
  observedAt: string;
  evidenceFingerprint: string | null;
};

export type CommandCenterSituation = {
  schema: 'CommandCenterSituation/v2' | string;
  generatedAt: string;
  workspaceId: string;
  state: 'LIVE' | 'DEGRADED' | 'UNKNOWN' | string;
  summary: {
    sourceCount: number;
    successful: number;
    failed: number;
    criticalFailures: string[];
  };
  sources: Record<string, CommandCenterSource>;
};

export async function getCommandCenterSituation(): Promise<CommandCenterSituation> {
  return api.request<CommandCenterSituation>('/command-center/situation');
}
