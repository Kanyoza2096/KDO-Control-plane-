import type { ControlCommandDefinition } from './controlPlaneCommands';
import { evaluateAutonomy, type AutonomyLevel } from './autonomyPolicy';
import { evaluateCommandSafety } from './commandSafetyContract';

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
  /**
   * A blocking gate that is unknown prevents admission. Non-blocking unknown
   * gates (optional contract metadata) are disclosed without overclaiming.
   */
  blocking: boolean;
}

/**
 * Shape produced by normalizeCommandDescriptor(). Per that contract, id,
 * description and minRole are required; risk, scopes, workspaceRequired,
 * lifecycle, observedAt and evidence are optional. Optional fields are never
 * treated as a match when they are absent.
 */
export interface AdvertisedCommand {
  id: string;
  minRole?: string;
  risk?: string;
  scopes?: string[];
  workspaceRequired?: boolean;
  lifecycle?: string;
  observedAt?: string;
  evidence?: string[];
}

export type GuardianPosture = 'locked' | 'unlocked' | 'unknown';

export interface IntakeAuthoritySnapshot {
  role: string;
  scopes: string[];
  workspaceId?: string;
  commandReady: boolean;
  commandAuthority?: string;
  guardianPosture: GuardianPosture;
  autonomyLevel: AutonomyLevel;
  advertisementState: 'loading' | 'ready' | 'error';
  advertised: AdvertisedCommand | null;
  acknowledged: boolean;
  /** Injected clock for deterministic freshness tests. */
  now?: number;
}

// KCPG descriptors accept both the severity vocabulary (low/medium/high) and
// the command vocabulary (safe/caution/dangerous). Treat them as equivalents.
// The risk/lifecycle/workspace/freshness predicates live in the shared
// commandSafetyContract evaluator so preview and dispatch cannot diverge.

function gate(id: string, label: string, status: IntakeGateStatus, detail: string, blocking = true): IntakeGate {
  return { id, label, status, detail, blocking };
}

/**
 * Preview-only admission assessment. The authoritative checks still run inside
 * runGovernedCommand immediately before dispatch; this function must never be
 * treated as a substitute for them.
 */
export function assessAdmission(def: ControlCommandDefinition, snapshot: IntakeAuthoritySnapshot): { eligible: boolean; gates: IntakeGate[] } {
  const gates: IntakeGate[] = [];
  const risky = def.risk !== 'safe';
  const hasAllScopes = snapshot.scopes.includes('*') || def.scopes.every((scope) => snapshot.scopes.includes(scope));
  const now = snapshot.now ?? Date.now();

  // Preview and dispatch share this exact safety contract. Do not relax it.
  const safety = evaluateCommandSafety({
    definition: def,
    advertised: snapshot.advertisementState === 'ready' ? snapshot.advertised : null,
    advertisementState: snapshot.advertisementState,
    sessionWorkspaceId: snapshot.workspaceId,
    now,
  });

  gates.push(gate(
    'authority',
    'Command authority',
    snapshot.commandReady ? 'pass' : 'fail',
    snapshot.commandReady ? 'Command authority is ready.' : `Command readiness is not established (${snapshot.commandAuthority || 'UNKNOWN'}).`,
  ));

  gates.push(gate(
    'role',
    `Role \u2265 ${def.requiredRole}`,
    roleRank(snapshot.role) >= roleRank(def.requiredRole) ? 'pass' : 'fail',
    `Session role is ${snapshot.role || 'unknown'}.`,
  ));

  gates.push(gate(
    'scopes',
    'Required scopes',
    hasAllScopes ? 'pass' : 'fail',
    hasAllScopes ? 'All declared scopes are present.' : `Missing: ${def.scopes.filter((scope) => !snapshot.scopes.includes(scope) && !snapshot.scopes.includes('*')).join(', ') || 'unknown'}.`,
  ));

  const advertisedWorkspaceRequired = snapshot.advertisementState === 'ready'
    && snapshot.advertised
    && typeof snapshot.advertised.workspaceRequired === 'boolean'
    ? snapshot.advertised.workspaceRequired
    : undefined;
  const workspaceDetail = safety.gateStatus.workspace === 'fail'
    ? (def.workspaceRequired
      ? 'This command requires an active workspace.'
      : 'KCPG requires a workspace for this command and no active workspace is bound.')
    : advertisedWorkspaceRequired === true && def.workspaceRequired === false
      ? 'KCPG requires a workspace but the command definition does not; the contract is mismatched.'
      : def.workspaceRequired
        ? `Workspace ${snapshot.workspaceId} is active.`
        : 'Workspace is not required by this command.';
  gates.push(gate('workspace', 'Workspace binding', safety.gateStatus.workspace, workspaceDetail));

  if (!risky) {
    gates.push(gate(
      'guardian',
      'Guardian posture',
      'pass',
      'Guardian lockdown does not block safe commands.',
      false,
    ));
  } else if (snapshot.guardianPosture === 'locked') {
    gates.push(gate(
      'guardian',
      'Guardian posture',
      'fail',
      'The authoritative Guardian posture is LOCKED; mutation commands are blocked.',
    ));
  } else if (snapshot.guardianPosture === 'unlocked') {
    gates.push(gate(
      'guardian',
      'Guardian posture',
      'pass',
      'The authoritative Guardian posture is UNLOCKED.',
    ));
  } else {
    gates.push(gate(
      'guardian',
      'Guardian posture',
      'unknown',
      'Guardian posture is unknown or unavailable. Cached "not locked" state is not proof of an unlocked posture, so a risky command cannot be cleared.',
    ));
  }

  const autonomy = evaluateAutonomy({
    level: snapshot.autonomyLevel || 'L1',
    guardianLocked: snapshot.guardianPosture === 'locked',
    commandRisk: def.risk,
    humanApproval: snapshot.acknowledged,
    actionBounded: def.risk !== 'dangerous',
    dryRunSupported: def.id === 'publish.dry_run',
    verificationSupported: Boolean(def.expectedEvent),
  });
  const autonomyBlocked = !autonomy.allowed && !autonomy.requiresHumanApproval;
  gates.push(gate(
    'autonomy',
    'Autonomy policy',
    autonomyBlocked ? 'fail' : autonomy.requiresHumanApproval && risky && !snapshot.acknowledged ? 'unknown' : 'pass',
    `${autonomy.reason}.${autonomy.requiresHumanApproval ? ' The governed pipeline still requires explicit confirmation before dispatch.' : ''}`,
    autonomyBlocked,
  ));

  gates.push(gate('registration', 'KCPG registration', safety.gateStatus.registration, safety.registrationDetail));

  if (safety.hasFreshness) {
    gates.push(gate('freshness', 'Gateway evidence freshness', safety.gateStatus.freshness, safety.freshnessDetail));
  }

  for (const advisory of safety.advisories) {
    gates.push(gate(
      'contract-parity',
      'Optional verification metadata',
      'unknown',
      advisory.detail,
      false,
    ));
  }

  if (risky) {
    gates.push(gate(
      'acknowledgement',
      'Explicit admission',
      snapshot.acknowledged ? 'pass' : 'fail',
      snapshot.acknowledged ? 'Operator acknowledged the governed dispatch.' : 'Acknowledge the risk before admission.',
    ));
  }

  const eligible = gates.every((item) => item.status !== 'fail')
    && gates.every((item) => !(item.blocking && item.status === 'unknown'));

  return { eligible, gates };
}

/**
 * Only registered, semantically direct cancellation paths are offered.
 * A missing mapping is reported as unavailable; the UI must not invent STOP.
 */
export const CANCELLATION_COMMANDS: Record<string, string> = {
  'director.start': 'director.stop',
};

export function getCancellationCommand(
  commandId: string,
  isRegistered?: (candidateId: string) => boolean,
): string | null {
  const target = CANCELLATION_COMMANDS[commandId];
  if (!target) return null;
  if (isRegistered && !isRegistered(target)) return null;
  return target;
}
