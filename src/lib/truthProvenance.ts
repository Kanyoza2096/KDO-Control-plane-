export type TruthProvenance = {
  source: string;
  authority: string;
  dataClass: 'OBSERVED' | 'DERIVED' | 'UNAVAILABLE';
  observedAt: string | null;
  freshness: 'FRESH' | 'STALE' | 'UNKNOWN';
  evidenceFingerprint: string | null;
};

type EvidenceProvenanceEnvelope = {
  schema?: string;
  source?: string;
  authority?: string;
  dataClass?: 'OBSERVED' | 'DERIVED' | 'UNAVAILABLE';
  observedAt?: string | number | null;
  evidenceFingerprint?: string | null;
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
 * Reads only the backend-issued provenance envelope. Browser refresh time,
 * generatedAt, and legacy read-only authority objects are not source attestations.
 */
export function buildTruthProvenance(source: string, raw: any, nowMs = Date.now()): TruthProvenance {
  const envelope = raw?.evidenceProvenance as EvidenceProvenanceEnvelope | undefined;
  const validEnvelope = envelope?.schema === 'KDOEvidenceProvenance/v1'
    && typeof envelope.source === 'string' && envelope.source.trim().length > 0
    && typeof envelope.authority === 'string' && envelope.authority.trim().length > 0;
  const observedAt = validEnvelope ? envelope?.observedAt : null;
  const dataClass = validEnvelope && (envelope?.dataClass === 'OBSERVED' || envelope?.dataClass === 'DERIVED')
    ? envelope.dataClass
    : raw == null ? 'UNAVAILABLE' : 'OBSERVED';
  const fingerprint = validEnvelope && typeof envelope?.evidenceFingerprint === 'string'
    && /^sha256:[a-f0-9]{64}$/i.test(envelope.evidenceFingerprint)
    ? envelope.evidenceFingerprint
    : null;

  return {
    source,
    authority: validEnvelope ? String(envelope?.authority) : 'UNKNOWN',
    dataClass,
    observedAt: typeof observedAt === 'string'
      ? observedAt
      : typeof observedAt === 'number' && Number.isFinite(observedAt)
        ? new Date(observedAt).toISOString()
        : null,
    freshness: classifyProvenanceFreshness(observedAt, nowMs),
    evidenceFingerprint: fingerprint,
  };
}

export function provenanceIsUsable(provenance: TruthProvenance): boolean {
  return (provenance.dataClass === 'OBSERVED' || provenance.dataClass === 'DERIVED')
    && provenance.authority !== 'UNKNOWN'
    && provenance.freshness === 'FRESH'
    && Boolean(provenance.evidenceFingerprint);
}
