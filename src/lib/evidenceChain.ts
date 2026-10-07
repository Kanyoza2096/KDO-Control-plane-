import type { TruthConflict } from './truthConflict';
import type { TruthProvenance } from './truthProvenance';

export type EvidenceChainLink = {
  kind: 'observation' | 'evidence' | 'decision';
  id: string;
  source: string;
  status: 'VERIFIED' | 'UNVERIFIED' | 'CONFLICTED' | 'MISSING';
  observedAt: string | null;
  fingerprint: string | null;
  detail: string;
};

export function buildEvidenceChain(
  provenance: TruthProvenance[],
  conflict: TruthConflict | null,
  posture: string,
): EvidenceChainLink[] {
  const links: EvidenceChainLink[] = [];
  for (const item of provenance) {
    const conflicted = Boolean(conflict?.conflicts?.some((entry: any) => entry.source === item.source));
    const verified = item.dataClass === 'OBSERVED' && item.freshness === 'FRESH' && item.authority !== 'UNKNOWN' && Boolean(item.evidenceFingerprint);
    links.push({
      kind: 'observation',
      id: `observation:${item.source}`,
      source: item.source,
      status: conflicted ? 'CONFLICTED' : verified ? 'VERIFIED' : item.dataClass === 'UNAVAILABLE' ? 'MISSING' : 'UNVERIFIED',
      observedAt: item.observedAt,
      fingerprint: item.evidenceFingerprint,
      detail: `${item.authority} / ${item.freshness}`,
    });
    if (item.evidenceFingerprint) {
      links.push({
        kind: 'evidence',
        id: `evidence:${item.evidenceFingerprint}`,
        source: item.source,
        status: conflicted ? 'CONFLICTED' : verified ? 'VERIFIED' : 'UNVERIFIED',
        observedAt: item.observedAt,
        fingerprint: item.evidenceFingerprint,
        detail: 'Authoritative evidence fingerprint supplied by the source',
      });
    }
  }
  links.push({
    kind: 'decision',
    id: 'decision:operational-posture',
    source: 'Command Center',
    status: conflict?.severity !== 'NONE' ? 'CONFLICTED' : links.some((link) => link.status === 'UNVERIFIED' || link.status === 'MISSING') ? 'UNVERIFIED' : 'VERIFIED',
    observedAt: null,
    fingerprint: null,
    detail: `Displayed posture: ${posture}. This is a projection, not execution authority.`,
  });
  return links;
}
