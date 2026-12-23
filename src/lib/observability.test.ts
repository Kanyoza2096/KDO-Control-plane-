import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  deriveTelemetryLink,
  displayMetric,
  formatAge,
  hasDashboardEvidence,
  healthTone,
  normalizeHealth,
  observeBoolean,
  observeNumber,
  telemetryLabel,
} from './observability';

/**
 * These tests pin the core control-plane invariant: the UI must never convert
 * UNKNOWN into HEALTHY, and must never invent a value for missing telemetry.
 */

describe('normalizeHealth', () => {
  it('maps healthy synonyms to healthy', () => {
    for (const s of ['healthy', 'ok', 'operational', 'nominal', 'up', 'active', 'running', 'alive']) {
      expect(normalizeHealth(s)).toBe('healthy');
    }
  });

  it('maps degraded/warning/unhealthy/critical/offline/stale', () => {
    expect(normalizeHealth('degraded')).toBe('degraded');
    expect(normalizeHealth('partial')).toBe('degraded');
    expect(normalizeHealth('warning')).toBe('warning');
    expect(normalizeHealth('warn')).toBe('warning');
    expect(normalizeHealth('unhealthy')).toBe('unhealthy');
    expect(normalizeHealth('down')).toBe('unhealthy');
    expect(normalizeHealth('critical')).toBe('critical');
    expect(normalizeHealth('offline')).toBe('offline');
    expect(normalizeHealth('stale')).toBe('stale');
  });

  it('is case- and whitespace-insensitive', () => {
    expect(normalizeHealth('  HEALTHY ')).toBe('healthy');
  });

  it('never invents healthy for null/unknown/garbage', () => {
    expect(normalizeHealth(null)).toBe('unknown');
    expect(normalizeHealth(undefined)).toBe('unknown');
    expect(normalizeHealth('')).toBe('unknown');
    expect(normalizeHealth('weird-status')).toBe('unknown');
    expect(normalizeHealth('n/a')).toBe('unknown');
  });
});

describe('hasDashboardEvidence', () => {
  it('rejects empty / primitive / array payloads', () => {
    expect(hasDashboardEvidence(null)).toBe(false);
    expect(hasDashboardEvidence(undefined)).toBe(false);
    expect(hasDashboardEvidence([])).toBe(false);
    expect(hasDashboardEvidence(42)).toBe(false);
    expect(hasDashboardEvidence('ok')).toBe(false);
  });

  it('rejects an object with no recognised evidence field', () => {
    expect(hasDashboardEvidence({ foo: 'bar' })).toBe(false);
    expect(hasDashboardEvidence({ status: '   ' })).toBe(false);
  });

  it('accepts a payload with recognised evidence', () => {
    expect(hasDashboardEvidence({ status: 'healthy' })).toBe(true);
    expect(hasDashboardEvidence({ uptime_seconds: 123 })).toBe(true);
    expect(hasDashboardEvidence({ counters: { calls: 5 } })).toBe(true);
  });
});

describe('deriveTelemetryLink', () => {
  afterEach(() => vi.useRealTimers());

  const t0 = new Date('2026-01-01T00:00:00.000Z').getTime();

  it('returns unknown when forceDemo is set', () => {
    expect(
      deriveTelemetryLink({
        isConnected: true,
        isUsingLiveBackendData: true,
        lastSyncAt: new Date(t0).toISOString(),
        forceDemo: true,
      }),
    ).toBe('unknown');
  });

  it('returns disconnected when neither socket nor REST is live', () => {
    expect(
      deriveTelemetryLink({ isConnected: false, isUsingLiveBackendData: false, lastSyncAt: null }),
    ).toBe('disconnected');
  });

  it('returns live when connected with a fresh sync', () => {
    vi.useFakeTimers();
    vi.setSystemTime(t0);
    expect(
      deriveTelemetryLink({
        isConnected: true,
        isUsingLiveBackendData: true,
        lastSyncAt: new Date(t0).toISOString(),
      }),
    ).toBe('live');
  });

  it('degrades to stale past the threshold and disconnects past 3x', () => {
    vi.useFakeTimers();
    vi.setSystemTime(t0 + 45_000);
    expect(
      deriveTelemetryLink({
        isConnected: true,
        isUsingLiveBackendData: true,
        lastSyncAt: new Date(t0).toISOString(),
      }),
    ).toBe('stale');

    vi.setSystemTime(t0 + 120_000);
    expect(
      deriveTelemetryLink({
        isConnected: true,
        isUsingLiveBackendData: true,
        lastSyncAt: new Date(t0).toISOString(),
      }),
    ).toBe('disconnected');
  });

  it('returns degraded when REST is live but the socket is not', () => {
    vi.useFakeTimers();
    vi.setSystemTime(t0);
    expect(
      deriveTelemetryLink({
        isConnected: false,
        isUsingLiveBackendData: true,
        lastSyncAt: new Date(t0).toISOString(),
      }),
    ).toBe('degraded');
  });
});

describe('formatAge', () => {
  const now = Date.parse('2026-01-01T00:00:00.000Z');

  it('returns never for null', () => {
    expect(formatAge(null)).toBe('never');
  });

  it('formats seconds / minutes / hours', () => {
    expect(formatAge(new Date(now - 4_000).toISOString(), now)).toBe('4s ago');
    expect(formatAge(new Date(now - 120_000).toISOString(), now)).toBe('2m ago');
    expect(formatAge(new Date(now - 7_200_000).toISOString(), now)).toBe('2h ago');
  });
});

describe('observeNumber / displayMetric', () => {
  it('never invents a value for missing data', () => {
    const m = observeNumber(undefined, 'none');
    expect(m.source).toBe('none');
    expect(m.value).toBeNull();
    expect(displayMetric(m)).toBe('—');
  });

  it('observes a real number and supports suffix/digits', () => {
    const m = observeNumber(97, 'backend');
    expect(displayMetric(m)).toBe('97');
    expect(displayMetric(m, { suffix: '%' })).toBe('97%');
    expect(displayMetric(observeNumber(97.5, 'backend'), { digits: 1 })).toBe('97.5');
  });

  it('parses numeric strings but rejects non-numeric', () => {
    expect(displayMetric(observeNumber('42', 'backend'))).toBe('42');
    expect(observeNumber('not-a-number', 'backend').source).toBe('none');
  });
});

describe('observeBoolean', () => {
  it('is unknown unless given a real boolean', () => {
    expect(observeBoolean('true', 'backend').source).toBe('none');
    expect(observeBoolean(true, 'backend').value).toBe(true);
  });
});

describe('healthTone / telemetryLabel', () => {
  it('maps health status to a tone', () => {
    expect(healthTone('healthy')).toBe('emerald');
    expect(healthTone('warning')).toBe('amber');
    expect(healthTone('critical')).toBe('red');
    expect(healthTone('unknown')).toBe('slate');
  });

  it('labels telemetry link states', () => {
    expect(telemetryLabel('live')).toBe('LIVE');
    expect(telemetryLabel('disconnected')).toBe('BACKEND DISCONNECTED');
    expect(telemetryLabel('unknown')).toBe('UNKNOWN');
  });
});
