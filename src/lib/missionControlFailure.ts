import { classifyApiFailure, sanitizeFailureMessage, type ApiFailure } from './apiFailure';

export interface MissionControlRefreshFailureView {
  failure: ApiFailure;
  retained: 'projection' | 'mission list';
  showStale: boolean;
  badge: string;
  banner: string;
  observedAtLabel: string;
}

function formatObservedAt(value: unknown): string {
  if (typeof value !== 'string' || !value.trim()) return 'Observation time not recorded';
  const parsed = Date.parse(value);
  if (!Number.isFinite(parsed)) return `Observed ${sanitizeFailureMessage(value) || 'time unreadable'}`;
  return `Observed at ${new Date(parsed).toISOString()}`;
}

/**
 * Build the retained-state disclosure for a Mission Control refresh failure.
 * The retained projection or mission list stays visible, but it is explicitly
 * labelled stale and its original observation time is preserved.
 */
export function describeMissionControlRefreshFailure(input: {
  error: unknown;
  missionCount: number;
  hasProjection: boolean;
  observedAt?: unknown;
}): MissionControlRefreshFailureView | null {
  if (input.error == null || input.error === '') return null;

  const failure = classifyApiFailure(input.error);
  const retained = input.hasProjection ? 'projection' : 'mission list';
  const showStale = input.missionCount > 0 || input.hasProjection;
  const observedAtLabel = formatObservedAt(input.observedAt);
  const badge = showStale ? `STALE · ${failure.categoryLabel}` : 'UNAVAILABLE';

  const scope = failure.connectivity
    ? 'the backend could not be reached or did not respond'
    : 'this is an authorization or request-context rejection, not a backend outage';
  const banner = showStale
    ? `Projection refresh failed (${failure.headline}). Showing the last successful ${retained}. ${observedAtLabel}. Retained as stale — ${scope}.`
    : `Projection refresh failed (${failure.headline}). No last successful ${retained} is available.`;

  return { failure, retained, showStale, badge, banner, observedAtLabel };
}
