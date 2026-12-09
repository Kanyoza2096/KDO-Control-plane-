export type SourceState =
  | 'LOADING'
  | 'OBSERVED'
  | 'EMPTY'
  | 'STALE'
  | 'UNAVAILABLE'
  | 'ERROR'
  | 'UNKNOWN';

export interface SourceStateInput {
  enabled: boolean;
  isLoading: boolean;
  isError: boolean;
  hasData: boolean;
  count?: number | null;
  shapeValid?: boolean;
}

/**
 * Derive a display state from explicit source evidence only. A successful read
 * is OBSERVED, not healthy; an empty collection is EMPTY, not unavailable.
 */
export function deriveSourceState({
  enabled,
  isLoading,
  isError,
  hasData,
  count,
  shapeValid,
}: SourceStateInput): SourceState {
  if (!enabled) return 'UNAVAILABLE';
  if (isLoading && !hasData) return 'LOADING';
  if (isError) return hasData ? 'STALE' : 'ERROR';
  if (!hasData) return 'UNAVAILABLE';
  if (shapeValid === false) return 'ERROR';
  if (count === 0) return 'EMPTY';
  if (typeof count === 'number' && Number.isFinite(count)) return 'OBSERVED';
  return 'UNKNOWN';
}

export function sourceStateTone(
  state: SourceState
): 'cyan' | 'warning' | 'error' | 'default' {
  if (state === 'OBSERVED') return 'cyan';
  if (state === 'LOADING' || state === 'STALE' || state === 'EMPTY') return 'warning';
  if (state === 'UNAVAILABLE' || state === 'ERROR') return 'error';
  return 'default';
}

export function sourceStateLabel(state: SourceState): string {
  if (state === 'OBSERVED') return 'OBSERVED';
  if (state === 'LOADING') return 'LOADING';
  if (state === 'EMPTY') return 'EMPTY';
  if (state === 'STALE') return 'STALE';
  if (state === 'UNAVAILABLE') return 'UNAVAILABLE';
  if (state === 'ERROR') return 'ERROR';
  return 'UNKNOWN';
}

export function parseObservedAt(value: unknown): number | null {
  if (typeof value === 'number') return Number.isFinite(value) && value > 0 ? value : null;
  if (typeof value !== 'string' || !value.trim()) return null;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function formatObservedAt(value: unknown): string {
  const parsed = parseObservedAt(value);
  return parsed === null ? 'READ TIME UNKNOWN' : new Date(parsed).toLocaleString();
}

/**
 * Return a backend collection only when the payload actually contains one.
 * Unlike a convenience `asList`, an unrecognized shape returns null so the
 * caller can mark the source ERROR instead of rendering a false empty state.
 */
export function readCollection(payload: unknown, keys: readonly string[]): any[] | null {
  if (!payload) return null;
  if (Array.isArray(payload)) return payload;
  if (typeof payload !== 'object') return null;
  const record = payload as Record<string, any>;
  for (const key of keys) {
    if (Array.isArray(record[key])) return record[key];
  }
  if (record.data && typeof record.data === 'object') {
    if (Array.isArray(record.data)) return record.data;
    for (const key of keys) {
      if (Array.isArray(record.data[key])) return record.data[key];
    }
  }
  return null;
}
