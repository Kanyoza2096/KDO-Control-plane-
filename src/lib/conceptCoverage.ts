/**
 * P54 enterprise concept coverage contract.
 * Metadata only: this does not authorize, execute, or declare runtime truth.
 */
export type ConceptCoverageStatus = 'VERY_STRONG' | 'STRONG' | 'STRONG_PARTIAL' | 'PARTIAL' | 'GAP';
export type ConceptCoveragePriority = 'P0' | 'P1';

export interface ConceptCoverageEntry {
  id: string;
  concept: string;
  status: ConceptCoverageStatus;
  priority: ConceptCoveragePriority;
  targetPass: string;
  reason: string;
}

export const ENTERPRISE_CONCEPT_COVERAGE: readonly ConceptCoverageEntry[] = [
  { id: 'resource-catalog', concept: 'Enterprise resource catalog / platform inventory', status: 'STRONG', priority: 'P0', targetPass: 'P55', reason: 'Unified read-only catalog projection now covers KDO control-plane resources with explicit observation and lifecycle semantics.' },
  { id: 'workflow-run', concept: 'Unified workflow and durable run model', status: 'STRONG', priority: 'P0', targetPass: 'P56', reason: 'Canonical kdo.run/v1 projection now unifies workflow history, transaction identity, steps and evidence without introducing execution authority.' },
  { id: 'ai-resource-plane', concept: 'AI agent/team/tool/model resource plane', status: 'STRONG_PARTIAL', priority: 'P0', targetPass: 'P57', reason: 'AI workforce and fabric exist; first-class resource projection is incomplete.' },
  { id: 'tool-mcp-governance', concept: 'Tool / MCP governance', status: 'GAP', priority: 'P0', targetPass: 'P58', reason: 'Tool and MCP concepts are not yet a complete governed resource lifecycle.' },
  { id: 'ai-model-governance', concept: 'AI model/provider governance', status: 'PARTIAL', priority: 'P1', targetPass: 'P57', reason: 'Model/provider concepts exist but are not unified into one governance plane.' },
  { id: 'knowledge-plane', concept: 'Evidence-aware knowledge plane', status: 'PARTIAL', priority: 'P1', targetPass: 'P59', reason: 'Knowledge exists; provenance, freshness, access and conflict semantics need convergence.' },
  { id: 'extension-registry', concept: 'Certified extension / marketplace registry', status: 'PARTIAL', priority: 'P1', targetPass: 'P60', reason: 'Marketplace exists but should align with provider/connector/capability certification.' },
  { id: 'cross-resource-investigation', concept: 'Cross-resource semantic investigation/search', status: 'STRONG_PARTIAL', priority: 'P1', targetPass: 'P61', reason: 'Search and investigation surfaces exist; unified cross-resource traversal remains.' },
  { id: 'governed-execution', concept: 'Governed execution authority', status: 'VERY_STRONG', priority: 'P0', targetPass: 'P62', reason: 'Canonical KCPG → Action Kernel path is established.' },
  { id: 'evidence-verification', concept: 'Evidence / receipt / verification', status: 'VERY_STRONG', priority: 'P0', targetPass: 'P62', reason: 'P53 explicitly separates completion, receipt and verification evidence.' },
  { id: 'reliability-reconciliation', concept: 'Reliability / reconciliation / recovery', status: 'VERY_STRONG', priority: 'P0', targetPass: 'P62', reason: 'Operational reliability and reconciliation concepts are already mature.' },
] as const;

export function getConceptCoverage(id: string): ConceptCoverageEntry | undefined {
  return ENTERPRISE_CONCEPT_COVERAGE.find((entry) => entry.id === id);
}
