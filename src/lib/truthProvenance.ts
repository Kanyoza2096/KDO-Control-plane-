export type TruthProvenance = {
  source: string;
  authority: string;
  dataClass: 'OBSERVED' | 'DERIVED' | 'UNAVAILABLE';
  observedAt: string | null;
  freshness: 'FRESH' | 'STALE' | 'UNKNOWN';
  evidenceFingerprint: string | null;
};

function parseObservedAt(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string') {
    const parsed = Date.parse(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

export function classifyProvenanceFreshness(
  observedAt: unknown,
  nowMs = Date.now(),
  maxAgeMs = 60_000,
): TruthProvenance['freshness'] {
  const parsed = parseObservedAt(observedAt);
  if (parsed === null || parsed > nowMs + 5_000) return 'UNKNOWN';
  return nowMs - parsed <= maxAgeMs ? 'FRESH' : 'STALE';
}

/**
 * Creates a provenance envelope without inventing evidence.
 * Browser refresh time is intentionally not used as observation time.
 */
export function buildTruthProvenance(source: string, raw: any, nowMs = Date.now()): TruthProvenance {
  const observedAt = raw?.observedAt ?? raw?.observed_at ?? raw?.observationTime ?? null;
  const dataClass = raw?.dataClass === 'DERIVED' || raw?.dataClass === 'UNAVAILABLE'
    ? raw.dataClass
    : raw?.dataClass === 'OBSERVED'
      ? 'OBSERVED'
      : raw == null
        ? 'UNAVAILABLE'
        : 'OBSERVED';

  return {
    source,
    authority: typeof raw?.authority === 'string' && raw.authority.trim() ? raw.authority : 'UNKNOWN',
    dataClass,
    observedAt: typeof observedAt === 'string' ? observedAt : typeof observedAt === 'number' ? new Date(observedAt).toISOString() : null,
    freshness: classifyProvenanceFreshness(observedAt, nowMs),
    evidenceFingerprint: typeof raw?.evidenceFingerprint === 'string' && raw.evidenceFingerprint.trim()
      ? raw.evidenceFingerprint
      : null,
  };
}

export function provenanceIsUsable(provenance: TruthProvenance): boolean {
  return provenance.dataClass === 'OBSERVED'
    && provenance.authority !== 'UNKNOWN'
    && provenance.freshness === 'FRESH'
    && Boolean(provenance.evidenceFingerprint);
}
