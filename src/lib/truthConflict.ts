export type TruthConflictSeverity = 'NONE' | 'WARNING' | 'CRITICAL';

export type TruthConflictCandidate = {
  source: string;
  semanticKey?: string | null;
  value: string | null | undefined;
  observedAt?: string | number | null;
  authority?: string | null;
};

export type TruthConflict = {
  key: string;
  severity: TruthConflictSeverity;
  conflictingSources: string[];
  values: string[];
  detail: string;
};

function normalized(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  const text = String(value).trim().toUpperCase();
  return text ? text : null;
}

function timestamp(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string') {
    const parsed = Date.parse(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

/**
 * Only comparable claims participate in conflict detection.
 *
 * A source must explicitly publish the same semanticKey as the other source,
 * have a backend-issued authority identity, and provide a fresh observation.
 * Generic endpoint states (e.g. health.status vs diagnostics.state) are not
 * comparable merely because both happen to contain words like LIVE/UNKNOWN.
 */
export function detectTruthConflict(
  key: string,
  candidates: TruthConflictCandidate[],
  maxAgeMs = 60_000,
  nowMs = Date.now(),
): TruthConflict {
  const observed = candidates
    .filter((candidate) => candidate.semanticKey === key)
    .filter((candidate) => typeof candidate.authority === 'string' && candidate.authority.trim().length > 0)
    .map((candidate) => ({ ...candidate, value: normalized(candidate.value), at: timestamp(candidate.observedAt) }))
    .filter((candidate) => candidate.value !== null)
    .filter((candidate) => candidate.at !== null && nowMs - (candidate.at as number) >= 0 && nowMs - (candidate.at as number) <= maxAgeMs);

  const values = [...new Set(observed.map((candidate) => candidate.value as string))];
  if (values.length <= 1) {
    return {
      key,
      severity: 'NONE',
      conflictingSources: [],
      values,
      detail: observed.length === 0
        ? `No comparable, fresh, authoritative claims were provided for ${key}.`
        : 'No fresh authoritative disagreement was observed.',
    };
  }

  const sources = observed.map((candidate) => candidate.source);
  const severity: TruthConflictSeverity = values.length >= 3 ? 'CRITICAL' : 'WARNING';
  return {
    key,
    severity,
    conflictingSources: sources,
    values,
    detail: `Authoritative observations disagree for ${key}; the Command Center will not choose a convenient value as truth.`,
  };
}
