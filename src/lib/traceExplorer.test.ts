import { describe, expect, it } from 'vitest';
import {
  buildWaterfall,
  deriveExplorerState,
  filterSpans,
  groupSpansByTrace,
  isErrorStatus,
  normalizeSpan,
  normalizeSpanList,
  parseStartMs,
  POLL_INTERVAL_MS,
  pollCadenceLabel,
  TRACE_STORE_ABSENCE_DETAIL,
} from './traceExplorer';

/**
 * The trace surface must never invent a span and must never claim to stream when
 * it polls. These tests pin both, plus real parent/child layout when data exists.
 */

const T0 = Date.parse('2026-12-26T09:00:00.000Z');

function span(over: Record<string, unknown> = {}) {
  return normalizeSpan({
    trace_id: 'trace-1',
    span_id: 'span-root',
    service: 'director',
    operation: 'director.wave',
    start_time: new Date(T0).toISOString(),
    duration_ms: 1000,
    status: 'ok',
    ...over,
  });
}

describe('pollCadenceLabel', () => {
  it('reports polling and never claims to be live', () => {
    const label = pollCadenceLabel();
    expect(label).toContain('POLLED');
    expect(label).toContain('12s');
    expect(label.toUpperCase()).not.toContain('LIVE');
  });

  it('honours a custom interval with a sane floor', () => {
    expect(pollCadenceLabel(3000)).toBe('POLLED · 3s');
    expect(pollCadenceLabel(10)).toBe('POLLED · 1s');
  });

  it('defaults match the page refetch interval', () => {
    expect(POLL_INTERVAL_MS).toBe(12_000);
  });
});

describe('deriveExplorerState', () => {
  it('is loading before any data arrives', () => {
    expect(deriveExplorerState({ isLoading: true, isError: false, spanCount: 0 })).toBe('loading');
  });

  it('is error only when there is no data and a failure', () => {
    expect(deriveExplorerState({ isLoading: false, isError: true, spanCount: 0 })).toBe('error');
  });

  it('is empty when settled with no data and no error', () => {
    expect(deriveExplorerState({ isLoading: false, isError: false, spanCount: 0 })).toBe('empty');
  });

  it('keeps real data visible through a failed refresh', () => {
    expect(deriveExplorerState({ isLoading: false, isError: true, spanCount: 3 })).toBe('ready');
    expect(deriveExplorerState({ isLoading: true, isError: false, spanCount: 3 })).toBe('ready');
  });
});

describe('normalizeSpan', () => {
  it('accepts snake_case and camelCase payloads', () => {
    const snake = normalizeSpan({ trace_id: 't', span_id: 's', parent_span_id: 'p', service: 'a', operation: 'b', duration_ms: 5 });
    expect(snake).toMatchObject({ traceId: 't', spanId: 's', parentSpanId: 'p', service: 'a', operation: 'b', durationMs: 5 });

    const camel = normalizeSpan({ traceId: 't2', spanId: 's2', parentSpanId: 'p2', startTime: '2026-01-01T00:00:00Z', durationMs: 7 });
    expect(camel).toMatchObject({ traceId: 't2', spanId: 's2', parentSpanId: 'p2', durationMs: 7 });
    expect(camel.startMs).toBe(Date.parse('2026-01-01T00:00:00Z'));
  });

  it('never invents a duration', () => {
    const row = normalizeSpan({ trace_id: 't', span_id: 's' });
    expect(row.durationMs).toBeNull();
    expect(row.startMs).toBeNull();
    expect(row.status).toBe('unset');
  });

  it('does not fabricate from junk input', () => {
    const row = normalizeSpan(null, 4);
    expect(row.traceId).toBe('trace-4');
    expect(row.spanId).toBe('span-4');
    expect(row.durationMs).toBeNull();
  });
});

describe('parseStartMs', () => {
  it('parses ISO and epoch, rejects junk', () => {
    expect(parseStartMs('2026-12-26T09:00:00.000Z')).toBe(T0);
    expect(parseStartMs(T0)).toBe(T0);
    expect(parseStartMs('not-a-date')).toBeNull();
    expect(parseStartMs(null)).toBeNull();
  });
});

describe('isErrorStatus', () => {
  it('recognizes failure vocabulary and HTTP error codes', () => {
    for (const s of ['error', 'failed', 'timeout', 'cancelled', 'outcome_unknown', '500', '404']) {
      expect(isErrorStatus(s)).toBe(true);
    }
  });

  it('treats ok/unset/2xx as not an error', () => {
    for (const s of ['ok', 'unset', '200', '204', '']) {
      expect(isErrorStatus(s)).toBe(false);
    }
  });
});

describe('normalizeSpanList + groupSpansByTrace', () => {
  it('flattens nested trace envelopes and groups by trace id', () => {
    const spans = normalizeSpanList({
      traces: [
        { trace_id: 'trace-a', spans: [{ span_id: 's1' }, { span_id: 's2' }] },
        { trace_id: 'trace-b', spans: [{ span_id: 's3' }] },
      ],
    });
    expect(spans).toHaveLength(3);
    const grouped = groupSpansByTrace(spans);
    expect(grouped.get('trace-a')).toHaveLength(2);
    expect(grouped.get('trace-b')).toHaveLength(1);
  });

  it('accepts a bare array of spans', () => {
    expect(normalizeSpanList([{ span_id: 'x' }, { span_id: 'y' }])).toHaveLength(2);
  });

  it('returns nothing for an empty or malformed payload — no placeholders', () => {
    expect(normalizeSpanList({ traces: [] })).toHaveLength(0);
    expect(normalizeSpanList(null)).toHaveLength(0);
    expect(normalizeSpanList({ unrelated: true })).toHaveLength(0);
  });
});

describe('buildWaterfall', () => {
  it('orders parents before children and assigns depth from real edges', () => {
    const spans = [
      span({ span_id: 'child', parent_span_id: 'root', operation: 'director.agent.execute', start_time: new Date(T0 + 200).toISOString(), duration_ms: 300 }),
      span({ span_id: 'root', parent_span_id: undefined, operation: 'director.wave', start_time: new Date(T0).toISOString(), duration_ms: 1000 }),
      span({ span_id: 'grandchild', parent_span_id: 'child', operation: 'director.adapter.invoke', start_time: new Date(T0 + 250).toISOString(), duration_ms: 100 }),
    ];
    const rows = buildWaterfall(spans);
    expect(rows.map((r) => r.spanId)).toEqual(['root', 'child', 'grandchild']);
    expect(rows.map((r) => r.depth)).toEqual([0, 1, 2]);
  });

  it('places spans on a shared time axis with measured offsets', () => {
    const rows = buildWaterfall([
      span({ span_id: 'root', duration_ms: 1000, start_time: new Date(T0).toISOString() }),
      span({ span_id: 'child', parent_span_id: 'root', duration_ms: 500, start_time: new Date(T0 + 500).toISOString() }),
    ]);
    const child = rows.find((r) => r.spanId === 'child')!;
    expect(child.offsetMs).toBe(500);
    expect(child.offsetPct).toBeCloseTo(50, 5);
    expect(child.widthPct).toBeCloseTo(50, 5);
  });

  it('does not crash and keeps bars proportional when start time is absent', () => {
    const single = buildWaterfall([span({ span_id: 'x', start_time: undefined })]);
    expect(single).toHaveLength(1);
    expect(single[0].offsetMs).toBe(0);
    expect(single[0].widthPct).toBe(100); // the only span is the whole trace

    const pair = buildWaterfall([
      span({ span_id: 'a', start_time: undefined, duration_ms: 1000 }),
      span({ span_id: 'b', start_time: undefined, duration_ms: 500 }),
    ]);
    const byId = Object.fromEntries(pair.map((r) => [r.spanId, r]));
    expect(byId.a.widthPct).toBe(100);
    expect(byId.b.widthPct).toBeCloseTo(50, 5);
    expect(byId.a.offsetMs).toBe(0);
    expect(byId.b.offsetMs).toBe(0);
  });

  it('appends orphans and cycles instead of dropping them', () => {
    const orphan = buildWaterfall([span({ span_id: 'o', parent_span_id: 'missing' })]);
    expect(orphan.map((r) => r.spanId)).toEqual(['o']);
    expect(orphan[0].depth).toBe(0);

    const cyclic = buildWaterfall([
      span({ span_id: 'a', parent_span_id: 'b' }),
      span({ span_id: 'b', parent_span_id: 'a' }),
    ]);
    expect(cyclic.map((r) => r.spanId).sort()).toEqual(['a', 'b']);
  });

  it('marks error spans without altering their data', () => {
    const rows = buildWaterfall([span({ span_id: 'e', status: 'failed' })]);
    expect(rows[0].isError).toBe(true);
    expect(rows[0].status).toBe('failed');
  });

  it('returns an empty layout for no spans', () => {
    expect(buildWaterfall([])).toEqual([]);
  });
});

describe('filterSpans', () => {
  const spans = [
    normalizeSpan({ trace_id: 't', span_id: 's1', service: 'director', operation: 'director.wave' }),
    normalizeSpan({ trace_id: 't', span_id: 's2', service: 'engine', operation: 'adapter.invoke' }),
  ];

  it('returns everything for a blank query', () => {
    expect(filterSpans(spans, '   ')).toHaveLength(2);
  });

  it('matches service or operation case-insensitively', () => {
    expect(filterSpans(spans, 'ENGINE').map((s) => s.spanId)).toEqual(['s2']);
    expect(filterSpans(spans, 'wave').map((s) => s.spanId)).toEqual(['s1']);
  });

  it('returns nothing when nothing matches', () => {
    expect(filterSpans(spans, 'zzz')).toHaveLength(0);
  });
});

describe('absence copy', () => {
  it('explains that absence is real, not simulated', () => {
    expect(TRACE_STORE_ABSENCE_DETAIL.toLowerCase()).toContain('not simulated');
  });
});
