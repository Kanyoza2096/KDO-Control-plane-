import { classifyFreshness } from './frontendResilience';

/**
 * Single, pure evaluator for the safety-critical parts of the KCPG command
 * contract. Both the local admission preview (commandIntake.assessAdmission)
 * and the browser dispatch guard (controlPlaneCommands.runControlCommand) call
 * this function, so the two predicates can never drift apart.
 *
 * The evaluator is intentionally fail-closed: a missing, invalid, stale or
 * mismatched safety-critical value is UNKNOWN or FAIL. This is a browser-side
 * UX guard only; KCPG remains the final authority and revalidates every
 * consequential action server-side.
 */

export type SafetyGateId = 'workspace' | 'registration' | 'freshness';
export type SafetyStatus = 'pass' | 'fail' | 'unknown';

export interface SafetyCommandDefinition {
  id: string;
  risk: 'safe' | 'caution' | 'dangerous';
  requiredRole: string;
  scopes: string[];
  workspaceRequired: boolean;
}

export interface SafetyAdvertisedDescriptor {
  id?: string | null;
  minRole?: string | null;
  risk?: string | null;
  scopes?: string[] | null;
  /** Kept as unknown so a non-boolean transport value fails closed. */
  workspaceRequired?: unknown;
  lifecycle?: string | null;
  observedAt?: string | null;
  evidence?: unknown;
}

export interface SafetyIssue {
  gate: SafetyGateId;
  code: string;
  severity: 'fail' | 'unknown';
  detail: string;
}

export interface SafetyAdvisory {
  gate: 'contract-parity';
  code: string;
  detail: string;
}

export interface SafetyEvaluation {
  ok: boolean;
  issues: SafetyIssue[];
  advisories: SafetyAdvisory[];
  gateStatus: Record<SafetyGateId, SafetyStatus>;
  registrationDetail: string;
  freshnessDetail: string;
  /** False when no descriptor is available to evaluate (registry loading/error). */
  hasFreshness: boolean;
}

export interface SafetyEvaluationInput {
  definition: SafetyCommandDefinition;
  advertised: SafetyAdvertisedDescriptor | null;
  advertisementState?: 'loading' | 'ready' | 'error';
  sessionWorkspaceId?: string | null;
  now: number;
}

// KCPG descriptors accept both the severity vocabulary (low/medium/high) and
// the command vocabulary (safe/caution/dangerous). Treat them as equivalents.
const RISK_EQUIVALENTS: Record<SafetyCommandDefinition['risk'], Set<string>> = {
  safe: new Set(['low', 'safe']),
  caution: new Set(['medium', 'caution']),
  dangerous: new Set(['high', 'dangerous']),
};

const ACCEPTED_LIFECYCLES = new Set(['BOUND', 'CERTIFIED', 'ACTIVE']);

function evaluateDescriptor(
  definition: SafetyCommandDefinition,
  advertised: SafetyAdvertisedDescriptor,
  now: number,
  issues: SafetyIssue[],
  advisories: SafetyAdvisory[],
): { registrationDetail: string; freshnessDetail: string } {
  const mismatches: string[] = [];
  const missing: string[] = [];

  if (!advertised.id) missing.push('id');
  else if (advertised.id !== definition.id) mismatches.push(`id ${advertised.id}`);

  if (!advertised.minRole) mismatches.push('minRole not advertised (required by descriptor contract)');
  else if (advertised.minRole !== definition.requiredRole) mismatches.push(`role ${advertised.minRole}`);

  if (!advertised.risk) missing.push('risk');
  else if (!RISK_EQUIVALENTS[definition.risk].has(advertised.risk)) mismatches.push(`risk ${advertised.risk}`);

  if (!advertised.lifecycle) missing.push('lifecycle');
  else if (!ACCEPTED_LIFECYCLES.has(advertised.lifecycle)) mismatches.push(`lifecycle ${advertised.lifecycle}`);

  if (definition.scopes.length > 0) {
    if (!Array.isArray(advertised.scopes)) missing.push('scopes');
    else {
      const gatewayScopes = new Set(advertised.scopes);
      const missingScopes = definition.scopes.filter((scope) => !gatewayScopes.has(scope));
      if (missingScopes.length) mismatches.push(`scopes missing ${missingScopes.join(', ')}`);
    }
  }

  // Workspace contract is compared in both directions. A non-boolean value is
  // UNKNOWN, never a silent pass.
  if (typeof advertised.workspaceRequired !== 'boolean') {
    missing.push('workspaceRequired');
  } else if (advertised.workspaceRequired !== definition.workspaceRequired) {
    mismatches.push(advertised.workspaceRequired
      ? 'workspace requirement contradicted (KCPG requires a workspace but the command definition does not)'
      : 'workspace requirement contradicted (the command definition requires a workspace but KCPG does not)');
  }

  if (advertised.lifecycle === 'CERTIFIED' || advertised.lifecycle === 'ACTIVE') {
    if (!Array.isArray(advertised.evidence)) missing.push('evidence');
    else if (advertised.evidence.length === 0) mismatches.push(`lifecycle ${advertised.lifecycle} without evidence`);
  }

  let registrationDetail: string;
  if (mismatches.length) {
    registrationDetail = `Contract mismatch: ${mismatches.join('; ')}.`;
    for (const detail of mismatches) issues.push({ gate: 'registration', code: 'contract_mismatch', severity: 'fail', detail });
  } else if (missing.length) {
    registrationDetail = `Safety-critical gateway metadata is UNKNOWN: ${missing.join(', ')}. Admission fails closed until the gateway advertises it.`;
    for (const field of missing) issues.push({ gate: 'registration', code: `metadata_unknown:${field}`, severity: 'unknown', detail: registrationDetail });
  } else {
    registrationDetail = `Gateway advertises ${advertised.id} with matching required role, risk, lifecycle, scope and workspace parity.`;
  }

  let freshnessDetail: string;
  if (!advertised.observedAt) {
    freshnessDetail = 'The gateway did not advertise an observation time. Freshness is UNKNOWN, so admission fails closed.';
    issues.push({ gate: 'freshness', code: 'observed_at_missing', severity: 'unknown', detail: freshnessDetail });
  } else {
    const observedMs = Date.parse(advertised.observedAt);
    if (!Number.isFinite(observedMs)) {
      freshnessDetail = `Gateway observedAt is invalid (${advertised.observedAt}). Admission is blocked.`;
      issues.push({ gate: 'freshness', code: 'observed_at_invalid', severity: 'fail', detail: freshnessDetail });
    } else {
      const maxAgeMs = definition.risk === 'dangerous' ? 60_000 : 300_000;
      const freshness = classifyFreshness(observedMs, now, maxAgeMs);
      if (freshness === 'fresh') {
        freshnessDetail = `Gateway evidence observed ${Math.max(0, now - observedMs)}ms ago within the ${maxAgeMs}ms budget.`;
      } else {
        freshnessDetail = `Gateway evidence is ${freshness} (observed ${advertised.observedAt}); re-observation is required before admission.`;
        issues.push({ gate: 'freshness', code: 'observed_at_stale', severity: 'fail', detail: freshnessDetail });
      }
    }
  }

  if (advertised.lifecycle === 'BOUND' && !Array.isArray(advertised.evidence)) {
    advisories.push({
      gate: 'contract-parity',
      code: 'evidence_optional_missing',
      detail: 'Not advertised by KCPG: evidence. Positive verification remains unproven; the authoritative pipeline still revalidates before dispatch.',
    });
  }

  return { registrationDetail, freshnessDetail };
}

export function evaluateCommandSafety(input: SafetyEvaluationInput): SafetyEvaluation {
  const { definition, advertised, advertisementState = 'ready', sessionWorkspaceId, now } = input;
  const issues: SafetyIssue[] = [];
  const advisories: SafetyAdvisory[] = [];

  const advertisedWorkspaceRequired = typeof advertised?.workspaceRequired === 'boolean' ? advertised.workspaceRequired : undefined;
  const effectiveWorkspaceRequired = definition.workspaceRequired || advertisedWorkspaceRequired === true;
  if (effectiveWorkspaceRequired && !sessionWorkspaceId) {
    issues.push({
      gate: 'workspace',
      code: 'workspace_missing_session',
      severity: 'fail',
      detail: definition.workspaceRequired
        ? 'This command requires an active workspace.'
        : 'KCPG requires a workspace for this command and no active workspace is bound.',
    });
  }

  let registrationDetail: string;
  let freshnessDetail = '';
  let hasFreshness = false;

  if (advertisementState === 'loading') {
    registrationDetail = 'Live command registry is still loading. Admission fails closed until the gateway advertises the command.';
    issues.push({ gate: 'registration', code: 'registry_loading', severity: 'unknown', detail: registrationDetail });
  } else if (advertisementState === 'error') {
    registrationDetail = 'Live command registry could not be read. Dispatch is blocked.';
    issues.push({ gate: 'registration', code: 'registry_error', severity: 'fail', detail: registrationDetail });
  } else if (!advertised) {
    registrationDetail = 'KCPG does not advertise this command. Dispatch is blocked.';
    issues.push({ gate: 'registration', code: 'not_advertised', severity: 'fail', detail: registrationDetail });
  } else {
    hasFreshness = true;
    const result = evaluateDescriptor(definition, advertised, now, issues, advisories);
    registrationDetail = result.registrationDetail;
    freshnessDetail = result.freshnessDetail;
  }

  const gateStatus: Record<SafetyGateId, SafetyStatus> = { workspace: 'pass', registration: 'pass', freshness: 'pass' };
  for (const issue of issues) {
    if (issue.severity === 'fail') gateStatus[issue.gate] = 'fail';
    else if (gateStatus[issue.gate] !== 'fail') gateStatus[issue.gate] = 'unknown';
  }

  return {
    ok: issues.length === 0,
    issues,
    advisories,
    gateStatus,
    registrationDetail,
    freshnessDetail,
    hasFreshness,
  };
}
