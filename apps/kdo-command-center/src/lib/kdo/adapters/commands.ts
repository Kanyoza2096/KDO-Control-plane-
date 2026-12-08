import { kdoRequest } from '../client';
import { summarizeCommandRegistry, type AdapterResult, type CommandRegistrySummary } from '../contracts';

/**
 * Read the governed command registry. Read-only: this adapter never dispatches
 * commands. Any future dispatch must go through the KDO Action Kernel and
 * KCPG governance/approval gates, not this client.
 */
export async function loadCommandRegistry(workspaceId?: string): Promise<AdapterResult<CommandRegistrySummary>> {
  const result = await kdoRequest('/commands', { workspaceId });
  if (result.status !== 'connected') return result;
  return {
    status: 'connected',
    data: summarizeCommandRegistry(result.data),
    source: result.source,
    observedAt: result.observedAt,
  };
}
