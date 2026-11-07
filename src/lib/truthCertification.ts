import type { TruthConflict } from './truthConflict';
import type { TruthProvenance } from './truthProvenance';

export type TruthCertificationStatus = 'CERTIFIED' | 'DEGRADED' | 'CONFLICTED' | 'UNKNOWN' | 'UNPROVEN';

export interface TruthCertification {
  status: TruthCertificationStatus;
  requiredEvidence: number;
  usableEvidence: number;
  staleEvidence: number;
  unknownEvidence: number;
  conflictCount: number;
  reasons: string[];
}

/**
 * Evaluates displayed operational truth without becoming an authority.
 * CERTIFIED here means "traceability requirements are satisfied for this projection",
 * never "the platform lifecycle is certified" and never "execution is authorized".
 */
export function certifyTruthProjection(
  provenance: readonly TruthProvenance[],
  conflicts: readonly TruthConflict[] = [],
): TruthCertification {
  const requiredEvidence = provenance.length;
  const usableEvidence = provenance.filter((item) =>
    (item.dataClass === 'OBSERVED' || item.dataClass === 'DERIVED') &&
    item.authority !== 'UNKNOWN' &&
    item.freshness === 'FRESH' &&
    Boolean(item.evidenceFingerprint),
  ).length;
  const staleEvidence = provenance.filter((item) => item.freshness === 'STALE').length;
  const unknownEvidence = provenance.filter((item) => item.freshness === 'UNKNOWN' || item.dataClass === 'UNAVAILABLE').length;
  const conflictCount = conflicts.length;
  const reasons: string[] = [];

  if (conflictCount > 0) reasons.push(`${conflictCount} authoritative truth conflict${conflictCount === 1 ? '' : 's'} detected`);
  if (staleEvidence > 0) reasons.push(`${staleEvidence} evidence source${staleEvidence === 1 ? '' : 's'} stale`);
  if (unknownEvidence > 0) reasons.push(`${unknownEvidence} evidence source${unknownEvidence === 1 ? '' : 's'} unknown or unavailable`);
  const missingFingerprint = provenance.filter((item) => (item.dataClass === 'OBSERVED' || item.dataClass === 'DERIVED') && item.freshness === 'FRESH' && !item.evidenceFingerprint).length;
  if (missingFingerprint > 0) reasons.push(`${missingFingerprint} fresh observation${missingFingerprint === 1 ? '' : 's'} missing an evidence fingerprint`);
  const missingAuthority = provenance.filter((item) => item.authority === 'UNKNOWN').length;
  if (missingAuthority > 0) reasons.push(`${missingAuthority} observation${missingAuthority === 1 ? '' : 's'} missing authoritative source identity`);

  let status: TruthCertificationStatus = 'CERTIFIED';
  if (conflictCount > 0) status = 'CONFLICTED';
  else if (staleEvidence > 0) status = 'DEGRADED';
  else if (requiredEvidence === 0 || unknownEvidence > 0) status = 'UNKNOWN';
  else if (usableEvidence !== requiredEvidence) status = 'UNPROVEN';

  return { status, requiredEvidence, usableEvidence, staleEvidence, unknownEvidence, conflictCount, reasons };
}

export function truthCertificationIsProjectionOnly(status: TruthCertificationStatus): true {
  void status;
  return true;
}
