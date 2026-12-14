/**
 * Browser-side query construction for the canonical operational-attention API.
 *
 * The backend derives the workspace from the authenticated request context.
 * This module therefore serialises only documented filter/pagination params and
 * can never emit `workspace_id`. It performs no I/O.
 */

export interface OperationalAttentionQueryParams {
  limit?: number;
  cursor?: string | null;
  kind?: string[];
  severity?: string[];
  status?: string[];
  sourceType?: string[];
  risk?: string[];
}

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(Math.max(Math.trunc(value), min), max);
}

function appendList(query: URLSearchParams, key: string, values?: string[]): void {
  if (!values) return;
  for (const value of values) {
    const text = String(value ?? '').trim();
    if (text) query.append(key, text);
  }
}

/** Serialise the bounded attention page query. Never includes a workspace param. */
export function buildOperationalAttentionQuery(params: OperationalAttentionQueryParams = {}): string {
  const query = new URLSearchParams();
  query.set('limit', String(clamp(params.limit ?? 50, 1, 200)));
  if (params.cursor) query.set('cursor', params.cursor);
  appendList(query, 'kind', params.kind);
  appendList(query, 'severity', params.severity);
  appendList(query, 'status', params.status);
  const serialised = query.toString();
  return serialised ? `?${serialised}` : '';
}

/** Serialise the operator-gated decision queue query. */
export function buildOperationalDecisionQueueQuery(params: OperationalAttentionQueryParams = {}): string {
  const query = new URLSearchParams();
  query.set('limit', String(clamp(params.limit ?? 50, 1, 200)));
  if (params.cursor) query.set('cursor', params.cursor);
  appendList(query, 'source_type', params.sourceType);
  appendList(query, 'risk', params.risk);
  const serialised = query.toString();
  return serialised ? `?${serialised}` : '';
}

/** Serialise the bounded recommendation query. */
export function buildOperationalRecommendationsQuery(limit = 50): string {
  return `?limit=${clamp(limit, 1, 200)}`;
}

/** Serialise the bounded event replay query. */
export function buildOperationalAttentionEventsQuery(params: { cursor?: string | null; limit?: number } = {}): string {
  const query = new URLSearchParams();
  query.set('limit', String(clamp(params.limit ?? 100, 1, 500)));
  if (params.cursor) query.set('cursor', params.cursor);
  return `?${query.toString()}`;
}
