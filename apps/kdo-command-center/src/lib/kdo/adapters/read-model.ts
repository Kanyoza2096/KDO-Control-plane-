import { kdoRequest } from '../client';
import { summarizeReadModel, type AdapterResult, type ReadModelSummary } from '../contracts';

/**
 * Read the KDO command-center read model. Only observed top-level keys and
 * array lengths are surfaced; no metrics are derived from absent fields.
 */
export async function loadCommandCenterReadModel(workspaceId?: string): Promise<AdapterResult<ReadModelSummary>> {
  const result = await kdoRequest('/command-center/read-model', { workspaceId });
  if (result.status !== 'connected') return result;
  const summary = summarizeReadModel(result.data);
  if (!summary) {
    return { status: 'error', reason: 'Read model response was not an object.', source: result.source };
  }
  return {
    status: 'connected',
    data: summary,
    source: result.source,
    observedAt: result.observedAt,
  };
}
