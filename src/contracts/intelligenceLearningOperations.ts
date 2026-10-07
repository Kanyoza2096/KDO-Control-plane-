export type IntelligenceState = 'OBSERVED' | 'DEGRADED' | 'UNAVAILABLE' | 'NOT_PROVEN';

export interface IntelligenceLearningSnapshot {
  schema: 'KDO.IntelligenceLearningSnapshot/v1';
  state: IntelligenceState;
  signals: Array<Record<string, unknown>>;
  knowledge: Array<Record<string, unknown>>;
  memory: Array<Record<string, unknown>>;
  evidence: Array<Record<string, unknown>>;
  recommendations: Array<Record<string, unknown>>;
  outcomes: Array<Record<string, unknown>>;
  experiments: Array<Record<string, unknown>>;
  learning: Array<Record<string, unknown>>;
  evidenceSources: string[];
  unavailableAreas: string[];
  observedAt: string;
  sourceAuthority: 'backend_observation';
  sideEffects: false;
}

const array = (v: unknown): Array<Record<string, unknown>> => Array.isArray(v) ? v.filter(Boolean) as Array<Record<string, unknown>> : [];
const nested = (v: any, keys: string[]) => { let x = v; for (const k of keys) x = x?.[k]; return x; };

export function buildIntelligenceLearningSnapshot(sources: Record<string, any>): IntelligenceLearningSnapshot {
  const read = sources.readModel;
  const learning = sources.learning;
  const knowledgeRaw = sources.knowledge;
  const dreams = sources.dreams;
  const experimentsRaw = sources.experiments;
  const model = read?.sections?.intelligence?.data ?? read?.sources?.intelligence ?? read?.intelligence ?? {};

  const signals = array(model.signals ?? model.observations ?? nested(read, ['sections','signals','data']));
  const knowledge = array(model.knowledge ?? knowledgeRaw?.knowledge ?? knowledgeRaw?.items ?? knowledgeRaw?.data ?? knowledgeRaw);
  const memory = array(model.memory ?? model.contexts ?? nested(learning, ['contexts']) ?? nested(dreams, ['patterns']));
  const evidence = array(model.evidence ?? model.observations ?? nested(learning, ['evidence']));
  const recommendations = array(model.recommendations ?? model.insights ?? nested(dreams, ['insights']) ?? nested(learning, ['recommendations']));
  const outcomes = array(model.outcomes ?? model.business_outcomes ?? nested(read, ['sections','outcomes','data']));
  const experiments = array(model.experiments ?? experimentsRaw?.experiments ?? experimentsRaw?.items ?? experimentsRaw?.data ?? experimentsRaw);
  const learningRows = array(model.learning ?? learning?.report ?? learning?.items ?? learning?.data ?? learning ?? dreams?.learning_curve);

  const evidenceSources: string[] = [];
  if (read) evidenceSources.push('command-center/read-model');
  if (learning) evidenceSources.push('director/learning');
  if (knowledgeRaw) evidenceSources.push('knowledge');
  if (dreams) evidenceSources.push('dreams/learning');
  if (experimentsRaw) evidenceSources.push('condition/experiments');

  const unavailableAreas: string[] = [];
  if (!signals.length) unavailableAreas.push('signals');
  if (!knowledge.length) unavailableAreas.push('knowledge');
  if (!memory.length) unavailableAreas.push('memory');
  if (!evidence.length) unavailableAreas.push('evidence');
  if (!recommendations.length) unavailableAreas.push('recommendations');
  if (!outcomes.length) unavailableAreas.push('outcomes');
  if (!experiments.length) unavailableAreas.push('experiments');
  if (!learningRows.length) unavailableAreas.push('learning');

  const state: IntelligenceState = !evidenceSources.length ? 'UNAVAILABLE' : read?.healthy === false ? 'DEGRADED' : 'OBSERVED';
  const observedAt = read?.observedAt ?? read?.observed_at ?? learning?.observedAt ?? learning?.observed_at ?? knowledgeRaw?.observedAt ?? knowledgeRaw?.observed_at ?? 'UNKNOWN';
  return { schema: 'KDO.IntelligenceLearningSnapshot/v1', state, signals, knowledge, memory, evidence, recommendations, outcomes, experiments, learning: learningRows, evidenceSources, unavailableAreas, observedAt, sourceAuthority: 'backend_observation', sideEffects: false };
}

export const INTELLIGENCE_LEARNING_CONTRACT = {
  schema: 'KDO.IntelligenceLearningContract/v1',
  readEndpoints: ['GET /command-center/read-model', 'GET /knowledge', 'GET /director/learning/report', 'GET /director/learning/contexts', 'GET /dreams/learning-curve', 'GET /dreams/insights', 'GET /condition/experiments'],
  boundary: 'OBSERVED ≠ INFERRED ≠ RECOMMENDED ≠ EXECUTED ≠ LEARNED',
  mutationBoundary: 'The Control Plane observes intelligence and learning evidence. It does not promote recommendations into actions or learning without canonical backend authority and evidence.',
  learningRule: 'A recommendation or outcome is not reusable learning merely because it exists; learning requires authoritative evidence and an explicit backend learning contract.',
} as const;
