import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError } from '../../lib/apiClient';
import { classifyFreshness, type FreshnessState } from '../../lib/frontendResilience';

export type DirectorSourceState =
  | 'LOADING'
  | 'OBSERVED'
  | 'EMPTY'
  | 'STALE'
  | 'UNAVAILABLE'
  | 'ERROR'
  | 'UNKNOWN';

export interface DirectorSource<T> {
  state: DirectorSourceState;
  data: T | null;
  error: string | null;
  observedAt: number | null;
  readAt: number | null;
  count: number | null;
  freshness: FreshnessState;
  refreshing: boolean;
}

const EMPTY_SOURCE: DirectorSource<unknown> = {
  state: 'UNKNOWN',
  data: null,
  error: null,
  observedAt: null,
  readAt: null,
  count: null,
  freshness: 'unknown',
  refreshing: false,
};

export function unwrap(value: any): any {
  return value?.data ?? value;
}

function asRecord(value: unknown): Record<string, any> | null {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, any> : null;
}

function parseTimestamp(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value > 0 && value < 100_000_000_000 ? value * 1000 : value;
  }
  if (typeof value !== 'string' || !value.trim()) return null;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function sourceTimestamp(payload: unknown): number | null {
  const root = asRecord(payload);
  if (!root) return null;
  const levels = [root, asRecord(root.data), asRecord(root.meta)].filter(Boolean) as Record<string, any>[];
  for (const level of levels) {
    for (const key of ['observed_at', 'observedAt', 'generated_at', 'generatedAt', 'updated_at', 'updatedAt', 'timestamp', 'ts']) {
      const parsed = parseTimestamp(level[key]);
      if (parsed !== null) return parsed;
    }
  }
  return null;
}

export function countRecords(value: unknown): number | null {
  if (Array.isArray(value)) return value.length;
  const record = asRecord(value);
  if (!record) return null;
  for (const key of ['items', 'results', 'records', 'missions', 'decisions', 'tasks', 'alerts', 'engines', 'capabilities', 'contexts', 'failures', 'plans', 'strategic_plans', 'transactions', 'approvals', 'events', 'nodes', 'edges']) {
    if (Array.isArray(record[key])) return record[key].length;
  }
  return null;
}

function errorMessage(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  return String(error ?? 'Unknown source error');
}

function unavailableStatus(error: unknown): boolean {
  if (!(error instanceof ApiError)) return false;
  return [404, 405, 501].includes(error.status);
}

interface UseDirectorSourceOptions<T> {
  load: () => Promise<any>;
  extract: (payload: any) => T | null;
  enabled: boolean;
  workspaceId: string;
  credentialStatus: string;
  pollMs?: number;
  staleAfterMs?: number;
  label: string;
}

/**
 * Workspace-scoped read source with explicit truth states. A new workspace or
 * session invalidates the previous observation immediately; late responses
 * from the old generation are discarded rather than allowed to overwrite the
 * new workspace. Polling never overlaps an in-flight read.
 */
export function useDirectorSource<T>({
  load,
  extract,
  enabled,
  workspaceId,
  credentialStatus,
  pollMs = 45_000,
  staleAfterMs = 5 * 60_000,
  label,
}: UseDirectorSourceOptions<T>): DirectorSource<T> & { refresh: () => void } {
  const [source, setSource] = useState<DirectorSource<T>>(EMPTY_SOURCE as DirectorSource<T>);
  const generationRef = useRef(0);
  const inFlightRef = useRef(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; };
  }, []);

  const run = useCallback(async (reset: boolean) => {
    if (!enabled) {
      if (!mountedRef.current) return;
      setSource({
        state: 'UNAVAILABLE',
        data: null,
        error: credentialStatus !== 'active'
          ? 'An active authenticated gateway session is required.'
          : 'No workspace is bound to the authenticated gateway session.',
        observedAt: null,
        readAt: Date.now(),
        count: null,
        freshness: 'unknown',
        refreshing: false,
      });
      return;
    }
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    const generation = generationRef.current;
    const readAt = Date.now();
    if (reset) {
      setSource({
        state: 'LOADING',
        data: null,
        error: null,
        observedAt: null,
        readAt,
        count: null,
        freshness: 'unknown',
        refreshing: true,
      });
    } else {
      setSource((current) => ({ ...current, refreshing: true }));
    }

    try {
      const raw = await load();
      if (!mountedRef.current || generation !== generationRef.current) return;
      const payload = unwrap(raw);
      if (raw?.ok === false || payload?.ok === false) {
        throw new Error(String(raw?.message ?? payload?.message ?? raw?.error ?? payload?.error ?? `${label} reported an unsuccessful response`));
      }
      const data = extract(payload);
      if (data === null || data === undefined) {
        throw new Error(`${label} returned no recognised payload.`);
      }
      const count = countRecords(data);
      const observedAt = sourceTimestamp(payload);
      const freshness = classifyFreshness(observedAt, Date.now(), staleAfterMs);
      const empty = count === 0;
      setSource({
        state: empty ? 'EMPTY' : freshness === 'stale' ? 'STALE' : 'OBSERVED',
        data,
        error: null,
        observedAt,
        readAt,
        count,
        freshness,
        refreshing: false,
      });
    } catch (error) {
      if (!mountedRef.current || generation !== generationRef.current) return;
      setSource((current) => ({
        ...current,
        state: current.data !== null ? 'STALE' : unavailableStatus(error) ? 'UNAVAILABLE' : 'ERROR',
        error: errorMessage(error),
        readAt,
        freshness: current.data !== null ? current.freshness : 'unknown',
        refreshing: false,
      }));
    } finally {
      if (generation === generationRef.current) inFlightRef.current = false;
    }
  }, [credentialStatus, enabled, extract, label, load, staleAfterMs]);

  useEffect(() => {
    generationRef.current += 1;
    inFlightRef.current = false;
    void run(true);
    if (!enabled || !pollMs) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') void run(false);
    }, pollMs);
    return () => {
      generationRef.current += 1;
      window.clearInterval(timer);
    };
  }, [credentialStatus, enabled, pollMs, run, workspaceId]);

  const refresh = useCallback(() => { void run(false); }, [run]);

  return { ...source, refresh };
}
