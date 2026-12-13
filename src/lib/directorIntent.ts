export interface DirectorIntentDraft {
  schemaVersion: 'kdo.director.intent.v1';
  objective: string;
  title: string;
  scope: string;
  acceptanceCriteria: string[];
  constraints: string[];
  riskFlags: string[];
  interpretation: {
    method: 'deterministic-ui-classification';
    modelValidated: false;
    capabilityValidated: false;
    missionGraphCompiled: false;
  };
}

export interface DirectorIntentAssessment {
  ready: boolean;
  missing: string[];
  draft: DirectorIntentDraft;
}

const RISK_PATTERNS: Array<[string, RegExp]> = [
  ['production-impact', /production|prod\b|live system/i],
  ['deployment', /deploy|release|publish to production/i],
  ['data-destructive', /delete|drop table|truncate|wipe|purge|overwrite/i],
  ['security-sensitive', /credential|secret|password|api.?key|token|permission|access control/i],
  ['customer-impact', /customer|client|user data|personal data/i],
];

function lines(value: string, limit: number): string[] {
  return value.split(/\r?\n/).map((item) => item.trim()).filter(Boolean).slice(0, limit);
}

export function assessDirectorIntent(
  objectiveInput: string,
  criteriaInput: string,
  constraintsInput: string,
): DirectorIntentAssessment {
  const objective = objectiveInput.trim().slice(0, 5000);
  const firstThought = objective.split(/[.!?\n]/).map((part) => part.trim()).find(Boolean) ?? '';
  const title = firstThought.replace(/^#{1,6}\s*/, '').replace(/^strategic plan:\s*/i, '').slice(0, 120);
  const acceptanceCriteria = lines(criteriaInput, 20);
  const constraints = lines(constraintsInput, 20);
  const scopeMatch = objective.match(/\b(?:workspace|repository|repo|service|project|tenant)\s*[:=]?\s*([a-z0-9._/-]{2,80})/i);
  const scope = scopeMatch ? scopeMatch[0].trim() : 'Not specified — confirm in Strategy Studio';
  const riskFlags = RISK_PATTERNS.filter(([, pattern]) => pattern.test(objective) || pattern.test(constraintsInput))
    .map(([flag]) => flag);
  const missing: string[] = [];
  if (objective.length < 12) missing.push('Provide a specific objective with a desired outcome.');
  if (acceptanceCriteria.length === 0) missing.push('Add at least one measurable acceptance criterion.');
  if (!scopeMatch) missing.push('Confirm the target workspace, repository, service, or project scope in Strategy Studio.');
  return {
    ready: objective.length >= 12 && acceptanceCriteria.length > 0 && Boolean(scopeMatch),
    missing,
    draft: {
      schemaVersion: 'kdo.director.intent.v1',
      objective,
      title,
      scope,
      acceptanceCriteria,
      constraints,
      riskFlags,
      interpretation: {
        method: 'deterministic-ui-classification',
        modelValidated: false,
        capabilityValidated: false,
        missionGraphCompiled: false,
      },
    },
  };
}
