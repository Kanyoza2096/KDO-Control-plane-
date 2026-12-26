/**
 * Trace Explorer presentation logic — pure, no React, no network.
 *
 * The KDO backend does not currently retain a queryable, workspace-scoped span
 * store (see docs/TRACE_EXPLORER_AUDIT_2026-12-26.md). This module therefore
 * does two honest things and nothing more:
 *
 *  1. Renders whatever the backend actually returns, correctly: real OTel-shaped
 *     spans are grouped by trace id and laid out as a parent/child waterfall
 *     with measured offsets. It never invents a span.
 *  2. States the polling cadence truthfully. A 12-second refetch is polling, not
 *     streaming, so it is never labelled "LIVE".
 */

export interface SpanRow {
  traceId: string;
  spanId: string;
  parentSpanId?: string;
  service: string;
  operation: string;
  /** Epoch milliseconds, or null when the payload carried no usable start time. */
  startMs: number | null;
  durationMs: number | null;
  status: string;
  attributes?: Record<string, unknown>;
}

export interface WaterfallRow extends SpanRow {
  /** 0 for a root span, +1 per parent edge actually present in the payload. */
  depth: number;
  offsetMs: number;
  offsetPct: number;
  widthPct: number;
  isError: boolean;
}

export type TraceExplorerState = 'loading' | 'error' | 'empty' | 'ready';

/** Refetch cadence for the trace list. Polling, deliberately not streaming. */
export const POLL_INTERVAL_MS = 12_000;

/** Shown in the empty state so the reason for "no traces" is not guessed. */
export const TRACE_STORE_ABSENCE_DETAIL =
  'No queryable, workspace-scoped trace store is wired to KDO yet — spans are ' +
  'exported off-box, not retained. This list is not simulated.';

const ERROR_STATUSES = new Set([
  'error',
  'failed',
  'failure',
  'timeout',
  'cancelled',
  'canceled',
  'outcome_unknown',
]);

function toNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() !== '' && Number.isFinite(Number(value))) {
    return Number(value);
  }
  return null;
}

/** Parse a start time from an ISO string or epoch value; null when unusable. */
export function parseStartMs(raw: unknown): number | null {
  if (typeof raw === 'number' && Number.isFinite(raw)) return raw;
  if (typeof raw === 'string' && raw.trim() !== '') {
    const parsed = Date.parse(raw);
    if (!Number.isNaN(parsed)) return parsed;
  }
  return null;
}

export function isErrorStatus(status: string): boolean {
  const s = String(status ?? '').trim().toLowerCase();
  if (!s) return false;
  if (ERROR_STATUSES.has(s)) return true;
  const code = Number(s);
  return Number.isFinite(code) && code >= 400;
}

/** Normalize one raw backend span into a bounded, well-typed row. */
export function normalizeSpan(raw: any, index = 0): SpanRow {
  const row = raw && typeof raw === 'object' ? raw : {};
  return {
    traceId: String(row.trace_id ?? row.traceId ?? row.trace ?? `trace-${index}`),
    spanId: String(row.span_id ?? row.spanId ?? row.id ?? `span-${index}`),
    parentSpanId:
      row.parent_span_id ?? row.parentSpanId ?? row.parent ?? undefined,
    service: String(row.service ?? row.component ?? row.name ?? 'unknown'),
    operation: String(row.operation ?? row.name ?? row.span_name ?? '—'),
    startMs: parseStartMs(row.start_time ?? row.startTime ?? row.timestamp),
    durationMs: toNumber(row.duration_ms ?? row.durationMs ?? row.duration ?? row.ms),
    status: String(row.status ?? row.status_code ?? 'unset'),
    attributes:
      row.attributes && typeof row.attributes === 'object' ? row.attributes : undefined,
  };
}

/** Flatten a backend payload that may nest spans under a trace envelope. */
export function normalizeSpanList(data: unknown): SpanRow[] {
  const records = extractRecords(data);
  const out: SpanRow[] = [];
  records.forEach((item: any, i: number) => {
    if (Array.isArray(item?.spans)) {
      const traceId = item.trace_id ?? item.traceId;
      item.spans.forEach((child: any, j: number) =>
        out.push(normalizeSpan({ ...child, trace_id: child?.trace_id ?? traceId }, i * 1000 + j))
      );
    } else {
      out.push(normalizeSpan(item, i));
    }
  });
  return out;
}

function extractRecords(data: unknown): any[] {
  if (Array.isArray(data)) return data;
  if (data && typeof data === 'object') {
    const obj = data as Record<string, unknown>;
    for (const key of ['traces', 'spans', 'items', 'data', 'records']) {
      if (Array.isArray(obj[key])) return obj[key] as any[];
    }
  }
  return [];
}

/** Group spans by trace id, preserving first-seen order. */
export function groupSpansByTrace(spans: SpanRow[]): Map<string, SpanRow[]> {
  const map = new Map<string, SpanRow[]>();
  for (const span of spans) {
    const existing = map.get(span.traceId);
    if (existing) existing.push(span);
    else map.set(span.traceId, [span]);
  }
  return map;
}

/**
 * Build a waterfall: order spans parents-before-children (depth-first), assign
 * each span depth from real parent edges, and place it on a shared time axis.
 * Orphans and cycles are appended at depth 0 rather than dropped.
 */
export function buildWaterfall(spans: SpanRow[]): WaterfallRow[] {
  if (spans.length === 0) return [];

  const byId = new Map<string, SpanRow>();
  for (const span of spans) byId.set(span.spanId, span);

  const childrenOf = new Map<string, SpanRow[]>();
  const roots: SpanRow[] = [];
  for (const span of spans) {
    const parent = span.parentSpanId;
    if (parent && parent !== span.spanId && byId.has(parent)) {
      const siblings = childrenOf.get(parent);
      if (siblings) siblings.push(span);
      else childrenOf.set(parent, [span]);
    } else {
      roots.push(span);
    }
  }

  const ordered: Array<{ span: SpanRow; depth: number }> = [];
  const visited = new Set<string>();
  const walk = (span: SpanRow, depth: number) => {
    if (visited.has(span.spanId)) return;
    visited.add(span.spanId);
    ordered.push({ span, depth });
    for (const child of childrenOf.get(span.spanId) ?? []) walk(child, depth + 1);
  };
  for (const root of roots) walk(root, 0);
  for (const span of spans) if (!visited.has(span.spanId)) walk(span, 0);

  const starts = ordered.map((o) => o.span.startMs).filter((v): v is number => v != null);
  const traceStart = starts.length ? Math.min(...starts) : 0;
  const ends = ordered
    .filter((o) => o.span.startMs != null && o.span.durationMs != null)
    .map((o) => (o.span.startMs as number) + (o.span.durationMs as number));
  const traceEnd = ends.length ? Math.max(...ends) : traceStart;
  // Without start times the envelope is a point; fall back to the longest span
  // so bars stay proportional to each other instead of every bar being full.
  const longestSpan = Math.max(
    ...ordered.map((o) => o.span.durationMs ?? 0),
    0
  );
  const traceDuration = Math.max(traceEnd - traceStart, longestSpan, 1);

  return ordered.map(({ span, depth }) => {
    const hasStart = span.startMs != null;
    const offsetMs = hasStart ? Math.max(0, (span.startMs as number) - traceStart) : 0;
    const offsetPct = hasStart ? clamp((offsetMs / traceDuration) * 100, 0, 100) : 0;
    const widthPct =
      span.durationMs != null && span.durationMs > 0
        ? clamp((span.durationMs / traceDuration) * 100, 1, 100 - offsetPct)
        : 0;
    return {
      ...span,
      depth,
      offsetMs,
      offsetPct,
      widthPct,
      isError: isErrorStatus(span.status),
    };
  });
}

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

/**
 * Derive the page state. Real data always wins over a transient refetch error so
 * a failed refresh does not blank a good snapshot.
 */
export function deriveExplorerState(input: {
  isLoading: boolean;
  isError: boolean;
  spanCount: number;
}): TraceExplorerState {
  if (input.spanCount > 0) return 'ready';
  if (input.isLoading) return 'loading';
  if (input.isError) return 'error';
  return 'empty';
}

/**
 * Truthful cadence label for a polled endpoint. Never returns "LIVE": this
 * surface has no streaming transport, so it reports the poll interval instead.
 */
export function pollCadenceLabel(intervalMs: number = POLL_INTERVAL_MS): string {
  const seconds = Math.max(1, Math.round(intervalMs / 1000));
  return `POLLED · ${seconds}s`;
}

/** Filter spans by a free-text query over service, operation, span and trace id. */
export function filterSpans(spans: SpanRow[], query: string): SpanRow[] {
  const q = String(query ?? '').trim().toLowerCase();
  if (!q) return spans;
  return spans.filter((span) =>
    [span.service, span.operation, span.spanId, span.traceId, span.status]
      .some((value) => String(value).toLowerCase().includes(q))
  );
}
