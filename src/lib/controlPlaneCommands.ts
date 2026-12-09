import { api, ApiError, dispatchGovernedCommand } from './apiClient';
import { confirmAction } from '../store/useConfirmStore';
import { evaluateAutonomy } from './autonomyPolicy';
import { reconcileAuthoritativeTransaction, reconcileCommand } from './commandReconciliation';
import { awaitCommandResult } from './commandEventReconciliation';
import { isUncertainCommandDispatch, normalizeCommandDispatch, normalizeCommandTransaction, normalizeCommandDescriptor } from './kcpgDomainContracts';
import { classifyFreshness } from './frontendResilience';
import { clearCommandIntentIdentity, getOrCreateCommandIntentIdentity } from './commandIntentIdentity';
export type ControlCommandRisk = 'safe' | 'caution' | 'dangerous';
export type ControlCommandLifecycle = 'authorizing' | 'dispatching' | 'acknowledged' | 'verifying' | 'completed' | 'failed' | 'uncertain' | 'cancelled';

export interface ControlCommandDefinition {
  id: string;
  label: string;
  description: string;
  risk: ControlCommandRisk;
  requiredRole: 'viewer' | 'operator' | 'admin' | 'owner';
  scopes: string[];
  workspaceRequired: boolean;
  expectedEvent?: string;
}

import { CANONICAL_CONTROL_COMMANDS } from './generatedControlCommands';
export const CONTROL_COMMANDS = CANONICAL_CONTROL_COMMANDS;

// Resilience operations are exposed by the KCPG transport but are not yet part
// of the generated registry snapshot. Keep them behind the same governed
// client-side safety pipeline until the gateway contract generator publishes
// them canonically. The live KCPG registry remains authoritative and must
// advertise the command before dispatch can occur.
const RESILIENCE_CONTROL_COMMANDS: ControlCommandDefinition[] = [
  { id: 'failure.scenario.execute', label: 'Failure Scenario Execute', description: 'Execute a bounded failure-injection scenario against an admitted non-production target', risk: 'dangerous', requiredRole: 'owner', scopes: ['control.write', 'diagnostics.execute'], workspaceRequired: true, expectedEvent: 'command.result' },
  { id: 'failure.run.recover', label: 'Failure Run Recover', description: 'Recover an admitted failure-injection run through the governed recovery path', risk: 'dangerous', requiredRole: 'operator', scopes: ['control.write', 'diagnostics.execute'], workspaceRequired: true, expectedEvent: 'command.result' },
  { id: 'failure.run.verify', label: 'Failure Run Verify', description: 'Verify the authoritative outcome of a failure-injection run', risk: 'caution', requiredRole: 'operator', scopes: ['control.write', 'diagnostics.execute'], workspaceRequired: true, expectedEvent: 'command.result' },
];

const LEGACY_TRANSPORT_COMMANDS: ControlCommandDefinition[] = [
  { id: 'onboarding.understand', label: 'Business Understanding', description: 'Analyze a workspace business description through the governed onboarding path', risk: 'safe', requiredRole: 'operator', scopes: ['control.write'], workspaceRequired: true, expectedEvent: 'command.result' },
  { id: 'onboarding.plan', label: 'Business Plan', description: 'Create a governed operating plan from the business understanding', risk: 'caution', requiredRole: 'operator', scopes: ['control.write'], workspaceRequired: true, expectedEvent: 'command.result' },
  { id: 'onboarding.provision', label: 'Business Provision', description: 'Provision the approved operating plan into the workspace', risk: 'dangerous', requiredRole: 'admin', scopes: ['control.write'], workspaceRequired: true, expectedEvent: 'command.result' },
  { id: 'outbox.item.reconcile', label: 'Outbox Reconcile', description: 'Reconcile an uncertain external execution through the canonical reconciliation boundary', risk: 'caution', requiredRole: 'operator', scopes: ['control.write', 'diagnostics.execute'], workspaceRequired: true, expectedEvent: 'command.result' },
  { id: 'ai.chat', label: 'AI Chat', description: 'Request an AI response through the governed AI command path', risk: 'caution', requiredRole: 'operator', scopes: ['control.write', 'ai.write'], workspaceRequired: true, expectedEvent: 'command.result' },
];

const WORKFLOW_CONTROL_COMMANDS: ControlCommandDefinition[] = [
  { id: 'director.collaboration.read', label: 'Read Director Collaboration History', description: 'Read workspace-scoped Director collaboration audit records', risk: 'safe', requiredRole: 'viewer', scopes: ['control.read', 'director.read'], workspaceRequired: true, expectedEvent: 'command.result' },
  { id: 'director.engineering_awareness.read', label: 'Read Director Engineering Awareness', description: 'Read recent evidence-backed engineering changes and verification states from KDO repositories', risk: 'safe', requiredRole: 'owner', scopes: ['control.read', 'director.read'], workspaceRequired: false, expectedEvent: 'command.result' },
  { id: 'workflow.job.cancel', label: 'Cancel Pending Workflow Job', description: 'Cancel a pending durable workflow job owned by the active workspace. Jobs already claimed by a worker cannot be cancelled.', risk: 'caution', requiredRole: 'operator', scopes: ['control.write', 'posts.write'], workspaceRequired: true, expectedEvent: 'command.result' },
  { id: 'posts.schedule', label: 'Queue Scheduled Post', description: 'Queue a durable one-off scheduled post for a workspace brand through the governed command path; publication remains separate', risk: 'safe', requiredRole: 'operator', scopes: ['control.write', 'posts.write'], workspaceRequired: true, expectedEvent: 'command.result' },
  { id: 'director.strategic_plan.create', label: 'Create Custom Director Strategic Plan', description: 'Create an advisory strategic plan from an operator-authored objective', risk: 'caution', requiredRole: 'operator', scopes: ['control.write', 'director.write'], workspaceRequired: true, expectedEvent: 'command.result' },
  { id: 'director.mission.stage', label: 'Stage Director Mission', description: 'Stage a freshly verified strategic plan as workspace-owned read-only review tasks awaiting explicit approval', risk: 'caution', requiredRole: 'operator', scopes: ['control.write', 'director.write'], workspaceRequired: true, expectedEvent: 'command.result' },
  { id: 'director.task.approve', label: 'Approve Director Mission Task', description: 'Record an explicit operator approval for a workspace-owned Director task', risk: 'dangerous', requiredRole: 'operator', scopes: ['control.write', 'director.write'], workspaceRequired: true, expectedEvent: 'command.result' },
  { id: 'director.task.reject', label: 'Reject Director Mission Task', description: 'Reject a workspace-owned Director task through the governed command path', risk: 'dangerous', requiredRole: 'operator', scopes: ['control.write', 'director.write'], workspaceRequired: true, expectedEvent: 'command.result' },
  { id: 'director.mission.runtime.task.assign', label: 'Assign Native Mission Task', description: 'Assign an admitted Director mission task to a registered read-only native engine adapter', risk: 'caution', requiredRole: 'operator', scopes: ['control.write', 'director.write'], workspaceRequired: true, expectedEvent: 'command.result' },
  { id: 'director.mission.runtime.task.execute', label: 'Execute Approved Native Mission Task', description: 'Execute a durably approved and dependency-ready Director mission task through its native adapter', risk: 'dangerous', requiredRole: 'operator', scopes: ['control.write', 'director.write'], workspaceRequired: true, expectedEvent: 'command.result' },
  { id: 'director.mission.runtime.task.recovery.review', label: 'Review Uncertain Mission Attempt', description: 'Record a workspace operator hold or reconciliation request without changing task execution authority', risk: 'caution', requiredRole: 'operator', scopes: ['control.write', 'director.write'], workspaceRequired: true, expectedEvent: 'command.result' },
  { id: 'director.mission.runtime.task.reconcile', label: 'Inspect Native Mission Attempt', description: 'Inspect and journal the exact native engine attempt outcome without replaying execution', risk: 'caution', requiredRole: 'operator', scopes: ['control.write', 'director.write'], workspaceRequired: true, expectedEvent: 'command.result' },
  { id: 'director.mission.runtime.engine.message', label: 'Ask Mission Peer Engine', description: 'Record a bounded engine-to-engine evidence challenge or clarification within an admitted mission', risk: 'caution', requiredRole: 'operator', scopes: ['control.write', 'director.write'], workspaceRequired: true, expectedEvent: 'command.result' },
  { id: 'director.mission.runtime.engine.message.answer', label: 'Request Mission Peer Response', description: 'Invoke the registered recipient adapter to answer a pending mission collaboration question', risk: 'caution', requiredRole: 'operator', scopes: ['control.write', 'director.write'], workspaceRequired: true, expectedEvent: 'command.result' },
  { id: 'director.task.verify_outcome', label: 'Verify Director Task Outcome', description: 'Reconcile a completed Director task against fresh authoritative observer evidence', risk: 'caution', requiredRole: 'operator', scopes: ['control.write', 'director.write'], workspaceRequired: true, expectedEvent: 'command.result' },
  { id: 'director.platform.task.verify_outcome', label: 'Verify Platform Director Task Outcome', description: 'Verify a platform-scoped Director task under platform super-admin authority', risk: 'caution', requiredRole: 'owner', scopes: ['control.write', 'director.write'], workspaceRequired: false, expectedEvent: 'command.result' },
];

const ALL_CONTROL_COMMANDS = [...CONTROL_COMMANDS, ...RESILIENCE_CONTROL_COMMANDS, ...LEGACY_TRANSPORT_COMMANDS, ...WORKFLOW_CONTROL_COMMANDS];

/** Deduplicated governed command catalogue for intake previews. */
export function listGovernedCommands(): ControlCommandDefinition[] {
  const seen = new Set<string>();
  return ALL_CONTROL_COMMANDS.filter((command) => {
    if (seen.has(command.id)) return false;
    seen.add(command.id);
    return true;
  });
}

export function getGovernedCommand(commandId: string): ControlCommandDefinition | undefined {
  return ALL_CONTROL_COMMANDS.find((command) => command.id === commandId);
}

export interface CommandRunResult {
  ok: boolean;
  message: string;
  lifecycle: ControlCommandLifecycle;
  commandId: string;
  correlationId?: string;
  transactionId?: string;
  verification?: 'verified' | 'pending' | 'not_supported';
  /** Raw authoritative dispatch payload, when the gateway exposes one. */
  data?: unknown;
}

export const ROLE_RANK: Record<string, number> = { viewer: 10, operator: 20, admin: 30, owner: 40 };
export function roleRank(role: string) { return ROLE_RANK[String(role || '').toLowerCase()] || 0; }

export async function runGovernedCommand(commandId: string, params: Record<string, unknown> = {}): Promise<CommandRunResult> {
  const def = ALL_CONTROL_COMMANDS.find((command) => command.id === commandId);
  if (!def) throw new Error(`Governed command is not registered: ${commandId}`);
  return runControlCommand(def, params);
}

export async function approveGovernedTransaction(commandId: string, transactionId: string): Promise<{ ok: boolean; message: string }> {
  const storeModule = await import('../store/useStore');
  let state = storeModule.useStore.getState();
  if (!state.authorityState.commandReady) return { ok: false, message: `DENIED — command authority is ${state.authorityState.commandAuthority}` };
  const session: any = await api.getSession();
  if (session?.status !== 'active') return { ok: false, message: 'DENIED — authoritative session is not active' };
  // Hydrate the projector from the same authoritative session used for the approval decision.
  storeModule.useStore.getState().setCredentialSession(session);
  state = storeModule.useStore.getState();
  if (state.workspaceId && String(session.workspaceId || '') !== String(state.workspaceId)) return { ok: false, message: 'DENIED — authoritative workspace session does not match the active workspace' };
  if (roleRank(state.operatorRole) < roleRank('admin')) return { ok: false, message: 'DENIED — transaction approval requires admin or owner authority' };
  const def = ALL_CONTROL_COMMANDS.find((command) => command.id === commandId);
  if (!def) return { ok: false, message: `${commandId}: governed command is not registered` };
  const advertisedRaw = await api.getControlCommands();
  const advertised = Array.isArray(advertisedRaw)
    ? advertisedRaw.map(normalizeCommandDescriptor).filter(Boolean)
    : (() => { const r = advertisedRaw as Record<string, unknown>; const list = Array.isArray(r?.commands) ? r.commands : Array.isArray(r?.data) ? r.data : []; return list.map(normalizeCommandDescriptor).filter(Boolean); })();
  const live = advertised.find((command) => command?.id === commandId);
  if (!live) return { ok: false, message: `${commandId}: KCPG has not registered this command; approval blocked` };
  const scopes = new Set(state.credentialScopes);
  if (!scopes.has('*') && (live.scopes || []).some((scope) => !scopes.has(scope))) return { ok: false, message: 'DENIED — current session lacks the command scope contract' };
  if (live.workspaceRequired && !state.workspaceId) return { ok: false, message: 'DENIED — workspace context is required' };
  try {
    await api.approveCommandTransaction(commandId, transactionId, state.workspaceId || String(session.workspaceId || ''));
    return { ok: true, message: `${commandId}: approval submitted to KCPG` };
  } catch (error) {
    const message = error instanceof ApiError ? `HTTP ${error.status}: ${error.message}` : error instanceof Error ? error.message : 'Approval failed';
    return { ok: false, message: `${commandId}: ${message}` };
  }
}

const IN_FLIGHT_COMMANDS = new Set<string>();

/**
 * Prevent duplicate consequential dispatches from repeated taps/clicks in the
 * same browser context. This is deliberately an in-memory UX guard, not an
 * authority boundary; KCPG idempotency remains the cross-tab/server boundary.
 */
function commandFlightKey(commandId: string, workspaceId?: unknown): string {
  return `${commandId}:${String(workspaceId || 'global')}`;
}

export async function runControlCommand(def: ControlCommandDefinition, params: Record<string, unknown> = {}): Promise<CommandRunResult> {
  const provisionalKey = commandFlightKey(def.id);
  if (IN_FLIGHT_COMMANDS.has(provisionalKey)) {
    return { ok: false, message: `${def.id}: command already in progress; duplicate dispatch blocked`, lifecycle: 'failed', commandId: def.id, verification: 'not_supported' };
  }
  IN_FLIGHT_COMMANDS.add(provisionalKey);
  let activeFlightKey = provisionalKey;
  let knownTransactionId: string | undefined;
  let knownCorrelationId: string | undefined;
  let knownIntentIdentity: Awaited<ReturnType<typeof getOrCreateCommandIntentIdentity>> | null = null;
  try {
  const storeModule = await import('../store/useStore');
  let state = storeModule.useStore.getState();

  // Revalidate the authoritative gateway session immediately before every
  // consequential dispatch. UI state is a cached projection and may be stale
  // after role, scope, workspace, or session revocation changes.
  let session: any;
  try {
    session = await api.getSession();
  } catch {
    return { ok: false, message: 'DENIED — authoritative session could not be revalidated', lifecycle: 'failed', commandId: def.id, verification: 'not_supported' };
  }
  if (session?.status !== 'active') {
    return { ok: false, message: 'DENIED — authoritative session is not active', lifecycle: 'failed', commandId: def.id, verification: 'not_supported' };
  }

  if (def.workspaceRequired && !session.workspaceId) {
    return { ok: false, message: 'DENIED — authoritative session has no workspace binding', lifecycle: 'failed', commandId: def.id, verification: 'not_supported' };
  }
  const requestedWorkspace = params.workspace_id ?? params.workspaceId;
  if (requestedWorkspace !== undefined && String(requestedWorkspace) !== String(session.workspaceId || '')) {
    return { ok: false, message: 'DENIED — command workspace does not match the authoritative session workspace', lifecycle: 'failed', commandId: def.id, verification: 'not_supported' };
  }

  // Hydrate the local projector from the authoritative session before checking
  // role/scope/workspace predicates. Never authorize from stale browser state.
  storeModule.useStore.getState().setCredentialSession(session);
  state = storeModule.useStore.getState();
  const authoritativeFlightKey = commandFlightKey(def.id, session.workspaceId);
  if (authoritativeFlightKey !== provisionalKey) {
    if (IN_FLIGHT_COMMANDS.has(authoritativeFlightKey)) {
      IN_FLIGHT_COMMANDS.delete(provisionalKey);
      return { ok: false, message: `${def.id}: command already in progress for this workspace; duplicate dispatch blocked`, lifecycle: 'failed', commandId: def.id, verification: 'not_supported' };
    }
    IN_FLIGHT_COMMANDS.add(authoritativeFlightKey);
    activeFlightKey = authoritativeFlightKey;
    IN_FLIGHT_COMMANDS.delete(provisionalKey);
  }

  if (!state.authorityState.commandReady) {
    return { ok: false, message: `DENIED — command authority is ${state.authorityState.commandAuthority}${state.authorityState.failure ? ` (${state.authorityState.failure})` : ''}`, lifecycle: 'failed', commandId: def.id, verification: 'not_supported' };
  }
  const autonomyLevel = state.autonomyLevel || 'L1';
  const guardianLocked = state.guardian.locked;
  const autonomy = evaluateAutonomy({
    level: autonomyLevel,
    guardianLocked,
    commandRisk: def.risk,
    humanApproval: false,
    actionBounded: def.risk !== 'dangerous',
    dryRunSupported: def.id === 'publish.dry_run',
    verificationSupported: Boolean(def.expectedEvent),
  });
  if (guardianLocked && def.risk !== 'safe') {
    return { ok: false, message: 'DENIED — GUARDIAN_LOCKED blocks all mutation commands', lifecycle: 'failed', commandId: def.id, verification: 'not_supported' };
  }
  const role = state.operatorRole;
  const scopes = new Set(state.credentialScopes);
  if (def.workspaceRequired && String(session.workspaceId || '') !== String(state.workspaceId || '')) {
    return { ok: false, message: 'DENIED — authoritative session workspace could not be established', lifecycle: 'failed', commandId: def.id, verification: 'not_supported' };
  }
  if (roleRank(role) < roleRank(def.requiredRole)) {
    return { ok: false, message: `DENIED — requires ${def.requiredRole} role`, lifecycle: 'failed', commandId: def.id };
  }
  if (!scopes.has('*') && def.scopes.some((scope) => !scopes.has(scope))) {
    return { ok: false, message: 'DENIED — required control scope is not present', lifecycle: 'failed', commandId: def.id };
  }
  if (def.workspaceRequired && !state.workspaceId) {
    return { ok: false, message: 'DENIED — workspace context is required', lifecycle: 'failed', commandId: def.id };
  }

  if (!autonomy.allowed && !autonomy.requiresHumanApproval) {
    return { ok: false, message: `DENIED — ${autonomy.reason}`, lifecycle: 'failed', commandId: def.id, verification: 'not_supported' };
  }

  if (def.risk !== 'safe') {
    const approved = await confirmAction({
      title: def.label,
      body: `${def.description}\n\nRisk: ${def.risk.toUpperCase()}\nWorkspace: ${state.workspaceId || 'not required'}\n\nDispatch acknowledgement is not proof of completion. The UI will remain explicit about verification.`,
      confirmLabel: 'DISPATCH COMMAND',
      danger: def.risk === 'dangerous',
      minRole: def.requiredRole,
    });
    if (!approved) return { ok: false, message: 'Cancelled by operator', lifecycle: 'cancelled', commandId: def.id };
  }

  try {
    // The browser registry is a UX allowlist; KCPG remains the authority.
    // Refuse to dispatch a command that the live gateway has not advertised.
    const advertisedRaw = await api.getControlCommands();
    const advertised = Array.isArray(advertisedRaw)
      ? advertisedRaw.map(normalizeCommandDescriptor).filter(Boolean)
      : (() => {
          const r = advertisedRaw as Record<string, unknown>;
          const list = Array.isArray(r?.commands) ? r.commands : Array.isArray(r?.data) ? r.data : [];
          return list.map(normalizeCommandDescriptor).filter(Boolean);
        })();
    const liveDefinition = advertised.find((command) => command?.id === def.id);
    if (!liveDefinition) {
      return { ok: false, message: `${def.id}: KCPG has not registered this command; dispatch blocked`, lifecycle: 'failed', commandId: def.id, verification: 'not_supported' };
    }
    const liveRisk = liveDefinition.risk;
    const expectedRisk = def.risk === 'safe' ? 'low' : def.risk === 'caution' ? 'medium' : 'high';
    if (liveRisk && liveRisk !== expectedRisk) {
      return { ok: false, message: `${def.id}: KCPG risk contract mismatch (UI=${expectedRisk}, gateway=${liveRisk})`, lifecycle: 'failed', commandId: def.id, verification: 'not_supported' };
    }
    if (liveDefinition.minRole !== def.requiredRole) {
      return { ok: false, message: `${def.id}: KCPG role contract mismatch (UI=${def.requiredRole}, gateway=${liveDefinition.minRole})`, lifecycle: 'failed', commandId: def.id, verification: 'not_supported' };
    }
    const gatewayScopes = new Set(liveDefinition.scopes || []);
    const missingScopes = (def.scopes || []).filter((scope) => !gatewayScopes.has(scope));
    if (missingScopes.length) {
      return { ok: false, message: `${def.id}: KCPG scope contract mismatch (missing ${missingScopes.join(', ')})`, lifecycle: 'failed', commandId: def.id, verification: 'not_supported' };
    }
    if (liveDefinition.workspaceRequired === false && def.workspaceRequired) {
      return { ok: false, message: `${def.id}: KCPG registration does not require the expected workspace scope`, lifecycle: 'failed', commandId: def.id, verification: 'not_supported' };
    }

    // Optional live lifecycle/evidence metadata is safety-critical when supplied.
    // Missing metadata is UNKNOWN; it is never promoted to ACTIVE/CERTIFIED.
    if (liveDefinition.lifecycle && !['BOUND', 'CERTIFIED', 'ACTIVE'].includes(liveDefinition.lifecycle)) {
      return { ok: false, message: `${def.id}: live lifecycle is ${liveDefinition.lifecycle}; dispatch blocked`, lifecycle: 'failed', commandId: def.id, verification: 'not_supported' };
    }
    if (liveDefinition.observedAt) {
      const observedMs = Date.parse(liveDefinition.observedAt);
      const maxAgeMs = def.risk === 'dangerous' ? 60_000 : 300_000;
      if (!Number.isFinite(observedMs) || classifyFreshness(observedMs, Date.now(), maxAgeMs) !== 'fresh') {
        return { ok: false, message: `${def.id}: live command evidence is stale or invalid; re-observation required`, lifecycle: 'failed', commandId: def.id, verification: 'not_supported' };
      }
    }
    if ((liveDefinition.lifecycle === 'CERTIFIED' || liveDefinition.lifecycle === 'ACTIVE') && liveDefinition.evidence && liveDefinition.evidence.length === 0) {
      return { ok: false, message: `${def.id}: lifecycle claims ${liveDefinition.lifecycle} without evidence; dispatch blocked`, lifecycle: 'failed', commandId: def.id, verification: 'not_supported' };
    }

    const actorId = String(session.sub ?? session.user_id ?? session.userId ?? session.user?.id ?? '');
    const intentWorkspaceId = def.id === 'director.strategic_plan.create'
      ? '__platform__'
      : String(session.workspaceId || state.workspaceId || '');
    knownIntentIdentity = await getOrCreateCommandIntentIdentity(
      def.id,
      intentWorkspaceId,
      actorId,
      params,
    );
    const intentId = knownIntentIdentity.intentId;
    const payload = { ...params, autonomy_level: autonomyLevel, intent_id: intentId };
    const response = await dispatchGovernedCommand(def.id, payload, intentId);
    const dispatch = normalizeCommandDispatch(response);
    const raw = response && typeof response === 'object' ? response as Record<string, unknown> : {};
    let transaction = dispatch?.transaction || normalizeCommandTransaction(raw.transaction);
    let transactionId = transaction?.transactionId || (typeof raw.transaction_id === 'string' ? raw.transaction_id : undefined) || (typeof raw.transactionId === 'string' ? raw.transactionId : undefined);
    let correlationId = transaction?.correlationId || (typeof raw.correlation_id === 'string' ? raw.correlation_id : undefined) || (typeof raw.correlationId === 'string' ? raw.correlationId : undefined);
    knownTransactionId = transactionId;
    knownCorrelationId = correlationId;
    const backendOk = dispatch?.ok !== false && raw.ok !== false;
    const immediateVerified = dispatch?.verification?.status === 'verified' || raw.verification === 'verified' || raw.verified === true;

    const uncertainDispatch = isUncertainCommandDispatch({ ...raw, status: dispatch?.status ?? raw.status, transaction });
    if (!backendOk && uncertainDispatch && !transactionId) {
      // A timeout envelope can omit its transaction. Search the authenticated,
      // read-only recent ledger using the same idempotency key before returning.
      // The strategic-plan command is stored under the platform transaction scope.
      const transactionWorkspace = def.id === 'director.strategic_plan.create'
        ? '__platform__'
        : String(state.workspaceId || '');
      try {
        const recent = await api.getRecentCommandTransactions(100, transactionWorkspace);
        const recentEnvelope = recent && typeof recent === 'object' ? recent as Record<string, unknown> : {};
        const recentData = recentEnvelope.data && typeof recentEnvelope.data === 'object'
          ? recentEnvelope.data as Record<string, unknown>
          : {};
        const recentRows = Array.isArray(recentEnvelope.transactions)
          ? recentEnvelope.transactions
          : Array.isArray(recentData.transactions) ? recentData.transactions as unknown[] : [];
        const recovered = recentRows.map(normalizeCommandTransaction).find((candidate) =>
          candidate?.commandId === def.id
          && candidate.idempotencyKey === intentId
          && candidate.workspaceId === transactionWorkspace
          && (!actorId || candidate.actorId === actorId)
        );
        if (recovered) {
          transaction = recovered;
          transactionId = recovered.transactionId;
          correlationId = recovered.correlationId || correlationId;
          knownTransactionId = transactionId;
          knownCorrelationId = correlationId;
        }
      } catch {
        // A failed recovery read must not turn an uncertain write into failure.
      }
    }

    if (!backendOk && uncertainDispatch && !transactionId) {
      return {
        ok: false,
        message: `${def.id}: dispatch outcome is uncertain; no transaction could be recovered yet. Do not submit a new intent; refresh the transaction feed and reconcile before retrying.`,
        lifecycle: 'uncertain',
        commandId: def.id,
        correlationId: transaction?.correlationId || correlationId,
        transactionId,
        verification: 'pending',
        data: raw,
      };
    }

    if (!backendOk && !uncertainDispatch) {
      // KCPG normally returns the reconciled result at the top level. Some
      // transport adapters wrap the response body in `data`; inspect both
      // shapes without discarding the durable transaction envelope.
      const nested = raw.data && typeof raw.data === 'object'
        ? raw.data as Record<string, unknown>
        : {};
      const outcome = { ...nested, ...raw };
      const errorPayload = outcome.error && typeof outcome.error === 'object'
        ? outcome.error as Record<string, unknown>
        : {};
      const errorMessage = typeof errorPayload.message === 'string'
        ? errorPayload.message
        : typeof outcome.message === 'string' ? outcome.message : 'backend rejected the command';
      const retrySafe = outcome.retryable === true && outcome.sideEffects === false;
      const outcomeTransaction = transaction || normalizeCommandTransaction(outcome.transaction);
      return {
        ok: false,
        message: retrySafe
          ? def.id + ': ' + errorMessage + '. No side effects occurred; retry is safe after the provider recovers.'
          : def.id + ': ' + errorMessage,
        lifecycle: 'failed',
        commandId: def.id,
        correlationId: outcomeTransaction?.correlationId || correlationId,
        transactionId: outcomeTransaction?.transactionId || transactionId,
        verification: 'not_supported',
        data: outcome,
      };
    }

    const transactionWorkspaceId = transaction?.workspaceId
      || (def.id === 'director.strategic_plan.create' ? '__platform__' : state.workspaceId || undefined);

    // A durable transaction ID gives the browser a safe reconciliation handle.
    // Poll KCPG's authoritative transaction state rather than treating 2xx as success.
    if (transactionId) {
      // Fast path: an authoritative command.result event may arrive before the
      // transaction poller observes the terminal state. Event identity is bound
      // to command + transaction + correlation + workspace; REST remains the
      // recovery/authoritative fallback when realtime delivery is absent.
      const realtime = await awaitCommandResult({
        commandId: def.id,
        transactionId,
        correlationId,
        workspaceId: transactionWorkspaceId,
        timeoutMs: 2_500,
      });
      if (realtime.state === 'VERIFIED' || realtime.state === 'FAILED') {
        if (realtime.state === 'VERIFIED') clearCommandIntentIdentity(knownIntentIdentity);
        return {
          ok: realtime.state === 'VERIFIED',
          message: realtime.detail,
          lifecycle: realtime.state === 'VERIFIED' ? 'completed' : 'failed',
          commandId: def.id,
          correlationId: realtime.transaction?.correlationId || correlationId,
          transactionId,
          verification: realtime.state === 'VERIFIED' ? 'verified' : 'not_supported',
          data: raw,
        };
      }

      const reconciliation = await reconcileAuthoritativeTransaction(
        async () => {
          const current = await api.getCommandTransaction(def.id, transactionId, transactionWorkspaceId);
          const normalized = normalizeCommandTransaction(
            current && typeof current === 'object' && 'transaction' in (current as Record<string, unknown>)
              ? (current as Record<string, unknown>).transaction
              : current
          );
          if (!normalized) throw new Error('KCPG returned an invalid command transaction contract');
          if (normalized.commandId !== def.id) throw new Error('KCPG transaction command identity mismatch');
          if (!transactionWorkspaceId || normalized.workspaceId !== transactionWorkspaceId) throw new Error('KCPG transaction workspace identity missing or mismatched');
          if (normalized.idempotencyKey && normalized.idempotencyKey !== intentId) throw new Error('KCPG transaction idempotency identity mismatch');
          if (actorId && normalized.actorId && normalized.actorId !== actorId) throw new Error('KCPG transaction actor identity mismatch');
          if (correlationId && normalized.correlationId !== correlationId) throw new Error('KCPG transaction correlation identity missing or mismatched');
          return normalized;
        },
        { timeoutMs: 12_000, intervalMs: 750 },
      );
      const tx = reconciliation.transaction;
      if (reconciliation.state === 'VERIFIED') clearCommandIntentIdentity(knownIntentIdentity);
      const finalCorrelationId = tx?.correlationId || correlationId;
      return {
        ok: reconciliation.state !== 'FAILED',
        message: reconciliation.state === 'VERIFIED'
          ? `${def.id}: verified by authoritative KCPG transaction`
          : reconciliation.state === 'FAILED'
            ? `${def.id}: failed — KCPG transaction reached ${tx?.phase || 'failed'}`
            : `${def.id}: dispatched — authoritative verification remains unresolved`,
        lifecycle: reconciliation.state === 'VERIFIED' ? 'completed' : reconciliation.state === 'FAILED' ? 'failed' : 'uncertain',
        commandId: def.id,
        correlationId: finalCorrelationId,
        transactionId,
        verification: reconciliation.state === 'VERIFIED' ? 'verified' : reconciliation.state === 'FAILED' ? 'not_supported' : 'pending',
        data: raw,
      };
    }

    const fallback = reconcileCommand({
      dispatchAccepted: backendOk,
      backendVerified: immediateVerified,
      backendFailed: !backendOk,
      expectedEvent: def.expectedEvent,
      observedEvent: typeof raw.event_type === 'string' ? raw.event_type : typeof raw.eventType === 'string' ? raw.eventType : undefined,
      transactionId,
      correlationId,
      detail: typeof raw.message === 'string' ? raw.message : undefined,
    });
    if (fallback.state === 'VERIFIED') clearCommandIntentIdentity(knownIntentIdentity);
    return {
      ok: true,
      message: fallback.state === 'VERIFIED' ? `${def.id}: verified by backend` : `${def.id}: acknowledged — no durable transaction was returned; verification remains unresolved`,
      lifecycle: fallback.state === 'VERIFIED' ? 'completed' : 'uncertain',
      commandId: def.id,
      correlationId,
      transactionId,
      verification: fallback.state === 'VERIFIED' ? 'verified' : 'pending',
      data: raw,
    };
  } catch (error) {
    const message = error instanceof ApiError ? `HTTP ${error.status}: ${error.message}` : error instanceof Error ? error.message : 'Command dispatch failed';
    return {
      ok: false,
      message: `${def.id}: ${message}. Authoritative outcome is unresolved; use the transaction/evidence reconciliation path rather than assuming failure.`,
      lifecycle: 'uncertain',
      commandId: def.id,
      correlationId: knownCorrelationId,
      transactionId: knownTransactionId,
      verification: 'pending',
    };
  }
  } finally {
    IN_FLIGHT_COMMANDS.delete(activeFlightKey);
  }
}
