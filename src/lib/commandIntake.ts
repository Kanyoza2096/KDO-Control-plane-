import type { ControlCommandDefinition } from './controlPlaneCommands';

const ROLE_RANK: Record<string, number> = { viewer: 10, operator: 20, admin: 30, owner: 40 };
const roleRank = (role: string) => ROLE_RANK[String(role || '').toLowerCase()] || 0;

export interface IntakeCandidate {
  command: ControlCommandDefinition;
  score: number;
  matchedTerms: string[];
}

const STOP_WORDS = new Set([
  'a', 'an', 'and', 'the', 'to', 'for', 'of', 'in', 'on', 'with', 'please', 'can', 'you', 'i', 'we',
  'run', 'start', 'make', 'do', 'now', 'this', 'that', 'it', 'my', 'our', 'is', 'are', 'be', 'from',
]);

const SYNONYMS: Record<string, string[]> = {
  publish: ['publish', 'post', 'content', 'draft'],
  post: ['post', 'posts', 'draft', 'publish'],
  draft: ['draft', 'posts', 'content'],
  guardian: ['guardian', 'scan', 'lockdown', 'blocklist'],
  security: ['security', 'guardian', 'scan'],
  lockdown: ['lockdown', 'guardian'],
  scan: ['scan', 'guardian'],
  director: ['director'],
  stop: ['stop', 'pause'],
  pause: ['pause', 'stop', 'autonomy'],
  autonomy: ['autonomy', 'pause', 'mode'],
  brand: ['brand'],
  knowledge: ['knowledge'],
  workspace: ['workspace'],
  key: ['key', 'api_key'],
  api: ['api_key'],
  rule: ['rule', 'automation'],
  automation: ['automation', 'rule'],
  circulation: ['circulation', 'heal', 'check'],
  meta: ['meta', 'diagnose', 'heal'],
  heal: ['heal', 'meta', 'circulation'],
  dream: ['dreams', 'insight'],
  profile: ['profile', 'ai_profile'],
  content: ['content', 'candidate', 'draft', 'publish'],
  social: ['social', 'account'],
  email: ['email'],
};

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, ' ')
    .split(/\s+/)
    .filter((token) => token.length > 1 && !STOP_WORDS.has(token));
}

function expand(tokens: string[]): string[] {
  const expanded = new Set(tokens);
  for (const token of tokens) {
    for (const synonym of SYNONYMS[token] ?? []) expanded.add(synonym);
  }
  return [...expanded];
}

/**
 * Deterministic local interpretation over the registered governed commands.
 * No model is called, no command is invented, and no score is presented as
 * intent certainty. Callers must still pass every admission gate.
 */
export function interpretObjective(objective: string, commands: readonly ControlCommandDefinition[]): IntakeCandidate[] {
  const rawTokens = tokenize(objective);
  if (!rawTokens.length) return [];
  const terms = expand(rawTokens);

  const candidates: IntakeCandidate[] = [];
  for (const command of commands) {
    const idTokens = new Set(tokenize(command.id.replace(/[._]/g, ' ')));
    const labelTokens = new Set(tokenize(command.label));
    const descriptionTokens = new Set(tokenize(command.description));
    const matched = new Set<string>();
    let score = 0;

    for (const term of terms) {
      if (idTokens.has(term)) {
        score += 3;
        matched.add(term);
      } else if (labelTokens.has(term)) {
        score += 2.5;
        matched.add(term);
      } else if (descriptionTokens.has(term)) {
        score += 1;
        matched.add(term);
      }
    }

    if (score >= 2) candidates.push({ command, score, matchedTerms: [...matched].sort() });
  }

  return candidates
    .sort((a, b) => b.score - a.score || a.command.id.length - b.command.id.length || a.command.id.localeCompare(b.command.id))
    .slice(0, 6);
}

export type IntakeGateStatus = 'pass' | 'fail' | 'unknown';

export interface IntakeGate {
  id: string;
  label: string;
  status: IntakeGateStatus;
  detail: string;
}

export interface AdvertisedCommand {
  id: string;
  risk?: string;
  minRole?: string;
  scopes?: string[];
  workspaceRequired?: boolean;
  lifecycle?: string;
  observedAt?: string;
  evidence?: string[];
}

export interface IntakeAuthoritySnapshot {
  role: string;
  scopes: string[];
  workspaceId?: string;
  commandReady: boolean;
  commandAuthority?: string;
  guardianLocked: boolean;
  advertisementState: 'loading' | 'ready' | 'error';
  advertised: AdvertisedCommand | null;
  acknowledged: boolean;
}

const RISK_MAP: Record<ControlCommandDefinition['risk'], string> = {
  safe: 'low',
  caution: 'medium',
  dangerous: 'high',
};

const ACCEPTED_LIFECYCLES = new Set(['BOUND', 'CERTIFIED', 'ACTIVE']);

/**
 * Preview-only admission assessment. The authoritative checks still run inside
 * runGovernedCommand immediately before dispatch; this function must never be
 * treated as a substitute for them.
 */
export function assessAdmission(def: ControlCommandDefinition, snapshot: IntakeAuthoritySnapshot): { eligible: boolean; gates: IntakeGate[] } {
  const gates: IntakeGate[] = [];
  const hasAllScopes = snapshot.scopes.includes('*') || def.scopes.every((scope) => snapshot.scopes.includes(scope));

  gates.push({
    id: 'authority',
    label: 'Command authority',
    status: snapshot.commandReady ? 'pass' : 'fail',
    detail: snapshot.commandReady ? 'Command authority is ready.' : `Command readiness is not established (${snapshot.commandAuthority || 'UNKNOWN'}).`,
  });

  gates.push({
    id: 'role',
    label: `Role ≥ ${def.requiredRole}`,
    status: roleRank(snapshot.role) >= roleRank(def.requiredRole) ? 'pass' : 'fail',
    detail: `Session role is ${snapshot.role || 'unknown'}.`,
  });

  gates.push({
    id: 'scopes',
    label: 'Required scopes',
    status: hasAllScopes ? 'pass' : 'fail',
    detail: hasAllScopes ? 'All declared scopes are present.' : `Missing: ${def.scopes.filter((scope) => !snapshot.scopes.includes(scope) && !snapshot.scopes.includes('*')).join(', ') || 'unknown'}.`,
  });

  gates.push({
    id: 'workspace',
    label: 'Workspace binding',
    status: def.workspaceRequired ? (snapshot.workspaceId ? 'pass' : 'fail') : 'pass',
    detail: def.workspaceRequired ? (snapshot.workspaceId ? `Workspace ${snapshot.workspaceId} is active.` : 'This command requires an active workspace.') : 'Workspace is not required by this command.',
  });

  gates.push({
    id: 'guardian',
    label: 'Guardian posture',
    status: snapshot.guardianLocked && def.risk !== 'safe' ? 'fail' : 'pass',
    detail: snapshot.guardianLocked && def.risk !== 'safe' ? 'Guardian lockdown blocks mutation commands.' : 'Guardian lockdown does not block this command.',
  });

  if (snapshot.advertisementState === 'loading') {
    gates.push({ id: 'registration', label: 'KCPG registration', status: 'unknown', detail: 'Live command registry is still loading.' });
  } else if (snapshot.advertisementState === 'error') {
    gates.push({ id: 'registration', label: 'KCPG registration', status: 'fail', detail: 'Live command registry could not be read. Dispatch is blocked.' });
  } else if (!snapshot.advertised) {
    gates.push({ id: 'registration', label: 'KCPG registration', status: 'fail', detail: 'KCPG does not advertise this command. Dispatch is blocked.' });
  } else {
    const live = snapshot.advertised;
    const riskMatches = !live.risk || live.risk === RISK_MAP[def.risk];
    const roleMatches = !live.minRole || live.minRole === def.requiredRole;
    const lifecycleOk = !live.lifecycle || ACCEPTED_LIFECYCLES.has(live.lifecycle);
    const passed = riskMatches && roleMatches && lifecycleOk;
    gates.push({
      id: 'registration',
      label: 'KCPG registration',
      status: passed ? 'pass' : 'fail',
      detail: passed
        ? `Gateway advertises ${live.id}${live.lifecycle ? ` · ${live.lifecycle}` : ''}.`
        : `Contract mismatch: risk ${live.risk || 'unknown'}, role ${live.minRole || 'unknown'}, lifecycle ${live.lifecycle || 'unknown'}.`,
    });
  }

  if (def.risk !== 'safe') {
    gates.push({
      id: 'acknowledgement',
      label: 'Explicit admission',
      status: snapshot.acknowledged ? 'pass' : 'fail',
      detail: snapshot.acknowledged ? 'Operator acknowledged the governed dispatch.' : 'Acknowledge the risk before admission.',
    });
  }

  return { eligible: gates.every((gate) => gate.status === 'pass'), gates };
}

/**
 * Only registered, semantically direct cancellation paths are offered.
 * A missing mapping is reported as unavailable; the UI must not invent STOP.
 */
export const CANCELLATION_COMMANDS: Record<string, string> = {
  'director.start': 'director.stop',
};

export function getCancellationCommand(commandId: string): string | null {
  return CANCELLATION_COMMANDS[commandId] ?? null;
}
