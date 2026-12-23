import { describe, it, expect } from 'vitest';
import { parseLiveDashboard, parseHealthDeep, parseGuardianIssues, asArray, num, str, bool, isRecord } from './contracts';

/**
 * Soft-validation contracts: never invent fields — only accept what the
 * backend actually sends.
 */
describe('primitive coercers', () => {
  it('num accepts finite numbers and numeric strings only', () => {
    expect(num(5)).toBe(5);
    expect(num('5')).toBe(5);
    expect(num('')).toBeNull();
    expect(num('abc')).toBeNull();
    expect(num(NaN)).toBeNull();
    expect(num(null)).toBeNull();
  });

  it('str accepts strings, numbers and booleans only', () => {
    expect(str('a')).toBe('a');
    expect(str(2)).toBe('2');
    expect(str(true)).toBe('true');
    expect(str({})).toBeNull();
  });

  it('bool only accepts booleans', () => {
    expect(bool(true)).toBe(true);
    expect(bool(false)).toBe(false);
    expect(bool('true')).toBeNull();
    expect(bool(1)).toBeNull();
  });

  it('asArray unwraps known collection keys without inventing one', () => {
    expect(asArray([1, 2])).toEqual([1, 2]);
    expect(asArray({ items: [1] })).toEqual([1]);
    expect(asArray({ records: [2] }, ['records'])).toEqual([2]);
    expect(asArray({ nothing: true })).toEqual([]);
    expect(asArray(null)).toEqual([]);
  });

  it('isRecord rejects arrays and null', () => {
    expect(isRecord({})).toBe(true);
    expect(isRecord([])).toBe(false);
    expect(isRecord(null)).toBe(false);
  });
});

describe('parseLiveDashboard', () => {
  it('returns null for non-records', () => {
    expect(parseLiveDashboard(null)).toBeNull();
    expect(parseLiveDashboard([])).toBeNull();
    expect(parseLiveDashboard('x')).toBeNull();
  });

  it('never invents numeric fields — absent values stay undefined', () => {
    const parsed = parseLiveDashboard({});
    expect(parsed).not.toBeNull();
    expect(parsed!.api_calls_today).toBeUndefined();
    expect(parsed!.posts_published).toBeUndefined();
    expect(parsed!.uptime_seconds).toBeUndefined();
    expect(parsed!.active_users).toBeUndefined();
  });

  it('falls back to counters for derived metrics without fabricating zero', () => {
    const parsed = parseLiveDashboard({ counters: { events_emitted: 12, posts_today: 3 } });
    expect(parsed!.api_calls_today).toBe(12);
    expect(parsed!.posts_published).toBe(3);
    // messages_today absent in both -> undefined, not 0
    expect(parsed!.messages_today).toBeUndefined();
  });

  it('accepts a top-level resources object when metrics are absent', () => {
    const parsed = parseLiveDashboard({ resources: { cpu_percent: 42 } });
    expect(parsed!.metrics?.resources?.cpu_percent).toBe(42);
  });

  it('keeps the raw payload for provenance', () => {
    const raw = { status: 'ok', extra: 'kept' };
    expect(parseLiveDashboard(raw)!.raw).toBe(raw);
  });
});

describe('parseHealthDeep', () => {
  it('parses only present fields', () => {
    const parsed = parseHealthDeep({ status: 'healthy', services_total: 4 });
    expect(parsed!.status).toBe('healthy');
    expect(parsed!.services_total).toBe(4);
    expect(parsed!.services_healthy).toBeUndefined();
  });

  it('returns null for non-records', () => {
    expect(parseHealthDeep([])).toBeNull();
  });
});

describe('parseGuardianIssues', () => {
  it('normalizes rows and defaults only genuinely missing labels', () => {
    const issues = parseGuardianIssues({ issues: [{ id: 'i1', title: 'Breach', severity: 'high' }] });
    expect(issues).toHaveLength(1);
    expect(issues[0]).toMatchObject({ id: 'i1', title: 'Breach', severity: 'high', status: 'open' });
  });

  it('returns an empty list rather than a fabricated row', () => {
    expect(parseGuardianIssues({})).toEqual([]);
  });
});
