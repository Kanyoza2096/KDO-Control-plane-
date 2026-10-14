export type TruthConflictSeverity = 'NONE' | 'WARNING' | 'CRITICAL';

export type TruthConflictCandidate = {
  source: string;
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
 * Conflicts are informational safety signals, never authority.
 * Only comparable, observed values participate; UNKNOWN/missing values do not.
 * A conflict is raised when two or more sources disagree on the same semantic key.
 */
export function detectTruthConflict(
  key: string,
  candidates: TruthConflictCandidate[],
  maxAgeMs = 60_000,
  nowMs = Date.now(),
): TruthConflict {
  const observed = candidates
    .map((candidate) => ({ ...candidate, value: normalized(candidate.value), at: timestamp(candidate.observedAt) }))
    .filter((candidate) => candidate.value !== null)
    .filter((candidate) => candidate.at !== null && nowMs - (candidate.at as number) >= 0 && nowMs - (candidate.at as number) <= maxAgeMs);

  const values = [...new Set(observed.map((candidate) => candidate.value as string))];
  if (values.length <= 1) {
    return { key, severity: 'NONE', conflictingSources: [], values, detail: 'No fresh authoritative disagreement was observed.' };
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
