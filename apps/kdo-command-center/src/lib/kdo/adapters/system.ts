import { kdoRequest } from '../client';
import {
  parseHealthDeep,
  parseLiveDashboard,
  parseSystemHealth,
  type AdapterResult,
  type HealthDeep,
  type LiveDashboard,
  type SystemHealth,
} from '../contracts';

function parseOrError<T>(
  result: Awaited<ReturnType<typeof kdoRequest>>,
  parse: (input: unknown) => T | null,
  label: string,
): AdapterResult<T> {
  if (result.status !== 'connected') return result;
  const parsed = parse(result.data);
  if (!parsed) {
    return { status: 'error', reason: `KCPG ${label} response had an unexpected shape.`, source: result.source };
  }
  return { status: 'connected', data: parsed, source: result.source, observedAt: result.observedAt };
}

export async function loadSystemHealth(workspaceId?: string): Promise<AdapterResult<SystemHealth>> {
  return parseOrError(await kdoRequest('/system/health', { workspaceId }), parseSystemHealth, '/system/health');
}

export async function loadDeepHealth(workspaceId?: string): Promise<AdapterResult<HealthDeep>> {
  return parseOrError(await kdoRequest('/health/deep', { workspaceId }), parseHealthDeep, '/health/deep');
}

export async function loadDashboardLive(workspaceId?: string): Promise<AdapterResult<LiveDashboard>> {
  return parseOrError(await kdoRequest('/dashboard/live', { workspaceId }), parseLiveDashboard, '/dashboard/live');
}
