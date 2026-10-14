/**
 * Evidence lineage contract for Command Center projections.
 * Projection-only: lineage explains how evidence supports a claim/effect.
 * It never grants execution, authorization, or provider authority.
 */
export const EVIDENCE_LINEAGE_CONTRACT = 'kdo.evidence-lineage/v1' as const;

export type LineageNodeKind =
  | 'OBSERVATION'
  | 'RECEIPT'
  | 'VERIFICATION'
  | 'RECONCILIATION'
  | 'EVIDENCE'
  | 'CLAIM'
  | 'ATTRIBUTED_EFFECT'
  | 'BUSINESS_OUTCOME';

export type LineageRelation =
  | 'OBSERVED_FROM'
  | 'SUPPORTED_BY'
  | 'VERIFIED_BY'
  | 'RECONCILED_BY'
  | 'DERIVED_FROM'
  | 'CORRELATED_WITH'
  | 'SUPERSEDES';

export type LineageTruth = 'OBSERVED' | 'VERIFIED' | 'CERTIFIED' | 'UNPROVEN' | 'UNKNOWN' | 'STALE' | 'CONFLICTED';

export interface EvidenceLineageNode {
  nodeId: string;
  kind: LineageNodeKind;
  workspaceId?: string;
  observedAt?: string;
  truth: LineageTruth;
  evidenceRefs: readonly string[];
}

export interface EvidenceLineageEdge {
  edgeId: string;
  from: string;
  to: string;
  relation: LineageRelation;
  observedAt?: string;
  evidenceRefs: readonly string[];
}

export interface EvidenceLineageGraph {
  lineageId: string;
  workspaceId?: string;
  nodes: readonly EvidenceLineageNode[];
  edges: readonly EvidenceLineageEdge[];
  generatedAt: string;
  authoritative: boolean;
}

export const EVIDENCE_LINEAGE_INVARIANTS = [
  'Every VERIFIED or CERTIFIED claim/effect must be traceable to explicit evidence references.',
  'Receipt, verification and reconciliation remain distinct lineage node kinds.',
  'A provider receipt is evidence of provider response, not proof of final system state.',
  'Verification establishes a truth assertion only within its declared evidence scope.',
  'Reconciliation establishes agreement or conflict with authoritative observed state; it does not rewrite history.',
  'CORRELATED_WITH never upgrades an attributed effect into a causal business outcome.',
  'STALE, CONFLICTED, UNKNOWN and UNPROVEN lineage cannot silently produce VERIFIED or CERTIFIED nodes.',
  'Supersession preserves prior lineage and does not delete historical evidence relationships.',
  'Lineage is projection metadata and never grants execution or authorization authority.',
] as const;

export function lineageAllowsVerified(node: EvidenceLineageNode, graph: EvidenceLineageGraph): boolean {
  if (node.truth === 'STALE' || node.truth === 'CONFLICTED' || node.truth === 'UNKNOWN' || node.truth === 'UNPROVEN') return false;
  if (node.evidenceRefs.length === 0) return false;
  return graph.authoritative;
}
