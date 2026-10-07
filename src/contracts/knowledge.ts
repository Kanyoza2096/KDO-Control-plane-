export const KNOWLEDGE_CONTRACT = 'kdo.knowledge/v1' as const;

export type KnowledgeTruth = 'OBSERVED' | 'DEGRADED' | 'UNKNOWN' | 'CONFLICTED' | 'STALE' | 'UNPROVEN';
export type KnowledgeDataClass = 'DOCUMENT' | 'OPERATIONAL_EVIDENCE' | 'AUTHORITATIVE_STATE' | 'DERIVED' | 'UNKNOWN';
export type KnowledgeSourceKind = 'BACKEND' | 'DOCUMENT' | 'EVIDENCE' | 'RESOURCE' | 'UNKNOWN';

export interface KnowledgeProvenance {
  sourceId: string;
  sourceKind: KnowledgeSourceKind;
  authority: string;
  observedAt: string | null;
  evidenceRefs: string[];
  evidenceFingerprint: string | null;
  provenanceRefs: string[];
}

export interface KnowledgeRecord {
  id: string;
  title: string;
  summary: string | null;
  contentType: string;
  dataClass: KnowledgeDataClass;
  truth: KnowledgeTruth;
  workspaceId: string | null;
  version: string | number | null;
  supersedesId: string | null;
  staleAt: string | null;
  updatedAt: string | null;
  provenance: KnowledgeProvenance;
  conflictRefs: string[];
}

export function normalizeKnowledgeRecord(raw: any, index = 0): KnowledgeRecord {
  const provenance = raw?.provenance ?? {};
  const evidenceRefs = Array.isArray(raw?.evidence_refs) ? raw.evidence_refs : Array.isArray(provenance.evidenceRefs) ? provenance.evidenceRefs : [];
  const conflictRefs = Array.isArray(raw?.conflict_refs) ? raw.conflict_refs : Array.isArray(raw?.conflicts) ? raw.conflicts : [];
  const truth = String(raw?.truth ?? raw?.truth_state ?? raw?.truthState ?? '').toUpperCase();
  const allowedTruth: KnowledgeTruth[] = ['OBSERVED','DEGRADED','UNKNOWN','CONFLICTED','STALE','UNPROVEN'];
  const dataClass = String(raw?.data_class ?? raw?.dataClass ?? '').toUpperCase();
  const allowedClass: KnowledgeDataClass[] = ['DOCUMENT','OPERATIONAL_EVIDENCE','AUTHORITATIVE_STATE','DERIVED','UNKNOWN'];
  const sourceKind = String(provenance.sourceKind ?? raw?.source_kind ?? raw?.sourceKind ?? '').toUpperCase();
  const allowedSource: KnowledgeSourceKind[] = ['BACKEND','DOCUMENT','EVIDENCE','RESOURCE','UNKNOWN'];

  return {
    id: String(raw?.id ?? raw?.knowledge_id ?? raw?.document_id ?? `unknown-${index}`),
    title: String(raw?.title ?? raw?.name ?? raw?.filename ?? raw?.id ?? `Knowledge ${index + 1}`),
    summary: typeof raw?.summary === 'string' ? raw.summary : null,
    contentType: String(raw?.doc_type ?? raw?.content_type ?? raw?.type ?? 'unknown'),
    dataClass: allowedClass.includes(dataClass as KnowledgeDataClass) ? dataClass as KnowledgeDataClass : 'UNKNOWN',
    truth: allowedTruth.includes(truth as KnowledgeTruth) ? truth as KnowledgeTruth : 'UNKNOWN',
    workspaceId: typeof raw?.workspace_id === 'string' ? raw.workspace_id : typeof raw?.workspaceId === 'string' ? raw.workspaceId : null,
    version: raw?.version ?? raw?.revision ?? null,
    supersedesId: typeof raw?.supersedes_id === 'string' ? raw.supersedes_id : typeof raw?.supersedesId === 'string' ? raw.supersedesId : null,
    staleAt: typeof raw?.stale_at === 'string' ? raw.stale_at : typeof raw?.staleAt === 'string' ? raw.staleAt : null,
    updatedAt: typeof raw?.updated_at === 'string' ? raw.updated_at : typeof raw?.indexed_at === 'string' ? raw.indexed_at : null,
    provenance: {
      sourceId: String(provenance.sourceId ?? raw?.source_id ?? raw?.source ?? 'UNKNOWN'),
      sourceKind: allowedSource.includes(sourceKind as KnowledgeSourceKind) ? sourceKind as KnowledgeSourceKind : 'UNKNOWN',
      authority: String(provenance.authority ?? raw?.authority ?? 'UNKNOWN'),
      observedAt: typeof provenance.observedAt === 'string' ? provenance.observedAt : typeof raw?.observed_at === 'string' ? raw.observed_at : null,
      evidenceRefs: evidenceRefs.map(String),
      evidenceFingerprint: typeof provenance.evidenceFingerprint === 'string' ? provenance.evidenceFingerprint : typeof raw?.evidence_fingerprint === 'string' ? raw.evidence_fingerprint : null,
      provenanceRefs: Array.isArray(provenance.provenanceRefs) ? provenance.provenanceRefs.map(String) : [],
    },
    conflictRefs: conflictRefs.map(String),
  };
}

export function knowledgeCanBeTreatedAsProven(record: KnowledgeRecord): boolean {
  return record.truth === 'OBSERVED'
    && record.provenance.authority !== 'UNKNOWN'
    && Boolean(record.provenance.observedAt)
    && Boolean(record.provenance.evidenceFingerprint || record.provenance.evidenceRefs.length);
}

export const KNOWLEDGE_INVARIANTS = [
  'Knowledge is a projection/read model; it is not execution authority.',
  'Document content is not authoritative operational state merely because it is indexed.',
  'Missing provenance remains UNKNOWN; the UI must not invent source, time, confidence, or evidence.',
  'Evidence references identify supporting evidence; they do not themselves prove final state.',
  'Stale or conflicted knowledge cannot be presented as current truth.',
  'Workspace scope is contextual and must agree with authoritative session state.',
  'Versioning and supersession preserve history rather than overwriting provenance.',
  'Knowledge writes, when supported, use the governed command path; the page never calls a low-level dispatcher.',
  'Operational conclusions must link back to evidence/provenance before being treated as proven.',
] as const;
