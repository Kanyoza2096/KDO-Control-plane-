import { api, ApiError } from './apiClient';
import { confirmAction } from '../store/useConfirmStore';

export type ControlCommandRisk = 'safe' | 'caution' | 'dangerous';
export type ControlCommandLifecycle = 'authorizing' | 'dispatching' | 'acknowledged' | 'verifying' | 'completed' | 'failed' | 'uncertain' | 'cancelled';

export interface ControlCommandDefinition {
  id: string;
  label: string;
  description: string;
  risk: ControlCommandRisk;
  requiredRole: 'viewer' | 'operator' | 'owner';
  scopes: string[];
  workspaceRequired: boolean;
  expectedEvent?: string;
}

export const CONTROL_COMMANDS: ControlCommandDefinition[] = [
  {
    id: 'autonomy.pause',
    label: 'Pause autonomy / workflow scheduling',
    description: 'Dispatches the authoritative autonomy.pause command through KCPG.',
    risk: 'dangerous', requiredRole: 'operator', scopes: ['control.write', 'autonomy.write'], workspaceRequired: true,
    expectedEvent: 'command.result',
  },
  {
    id: 'publish.dry_run',
    label: 'Run publish dry-run',
    description: 'Exercises the publish path without creating a live social post.',
    risk: 'caution', requiredRole: 'operator', scopes: ['control.write', 'diagnostics.execute'], workspaceRequired: true,
    expectedEvent: 'command.result',
  },
  {
    id: 'director.hands',
    label: 'Inspect Director capability bindings',
    description: 'Reads the authoritative Director hands/capability binding surface.',
    risk: 'safe', requiredRole: 'owner', scopes: ['control.read', 'diagnostics.read'], workspaceRequired: true,
  },
];

export interface CommandRunResult {
  ok: boolean;
  message: string;
  lifecycle: ControlCommandLifecycle;
  commandId: string;
  correlationId?: string;
  transactionId?: string;
  verification?: 'verified' | 'pending' | 'not_supported';
}

function roleRank(role: string) { return ({ viewer: 1, operator: 2, admin: 3, owner: 3 } as Record<string, number>)[role] || 0; }

export async function runControlCommand(def: ControlCommandDefinition, rationale?: string): Promise<CommandRunResult> {
  const state = (await import('../store/useStore')).useStore.getState();
  const role = state.operatorRole;
  const scopes = new Set(state.credentialScopes);
  if (roleRank(role) < roleRank(def.requiredRole)) {
    return { ok: false, message: `DENIED — requires ${def.requiredRole} role`, lifecycle: 'failed', commandId: def.id };
  }
  if (!scopes.has('*') && def.scopes.some((scope) => !scopes.has(scope))) {
    return { ok: false, message: 'DENIED — required control scope is not present', lifecycle: 'failed', commandId: def.id };
  }
  if (def.workspaceRequired && !state.workspaceId) {
    return { ok: false, message: 'DENIED — workspace context is required', lifecycle: 'failed', commandId: def.id };
  }
  if (def.risk !== 'safe' && !rationale?.trim()) {
    return { ok: false, message: 'DENIED — operator rationale is required for mutating commands', lifecycle: 'failed', commandId: def.id };
  }

  if (def.risk !== 'safe') {
    const approved = await confirmAction({
      title: def.label,
      body: `${def.description}\n\nRisk: ${def.risk.toUpperCase()}\nWorkspace: ${state.workspaceId || 'not required'}\nOperator rationale: ${rationale?.trim() || 'not provided'}\n\nDispatch acknowledgement is not proof of completion. The UI will remain explicit about verification.`,
      confirmLabel: 'DISPATCH COMMAND',
      danger: def.risk === 'dangerous',
      minRole: def.requiredRole === 'owner' ? 'admin' : def.requiredRole,
    });
    if (!approved) return { ok: false, message: 'Cancelled by operator', lifecycle: 'cancelled', commandId: def.id };
  }

  try {
    const reason = rationale?.trim();
    const payload: Record<string, unknown> | undefined = def.id === 'publish.dry_run'
      ? { topic: 'control-plane verification', ...(reason ? { operator_reason: reason } : {}) }
      : reason ? { operator_reason: reason } : undefined;
    const response = await api.executeControlCommand(def.id, payload);
    const transactionId = response?.transaction_id || response?.transactionId || response?.command_id || response?.transaction?.transactionId;
    const backendOk = response?.ok !== false;
    const verified = backendOk && (
      response?.verification === 'verified' ||
      response?.verification?.status === 'verified' ||
      response?.verification?.outcome === 'confirmed' ||
      response?.transaction?.phase === 'completed' ||
      response?.transaction?.verification?.outcome === 'confirmed' ||
      response?.verified === true
    );
    const verificationUnsupported = response?.verification?.status === 'not_supported';
    const uncertain = response?.uncertain === true || response?.transaction?.phase === 'uncertain';
    return {
      // `ok` means verified completion, not merely HTTP acceptance.
      ok: verified,
      message: verified ? `${def.id}: verified by backend` : uncertain ? `${def.id}: result uncertain — inspect the durable transaction before retrying` : backendOk ? `${def.id}: acknowledged — ${verificationUnsupported ? 'authoritative verification is not supported' : 'awaiting authoritative verification'}` : `${def.id}: backend rejected the command`,
      lifecycle: verified ? 'completed' : uncertain ? 'uncertain' : backendOk ? 'verifying' : 'failed',
      commandId: def.id,
      correlationId: response?.correlation_id || response?.correlationId || response?.transaction?.correlationId,
      transactionId,
      verification: verified ? 'verified' : verificationUnsupported ? 'not_supported' : 'pending',
    };
  } catch (error) {
    const message = error instanceof ApiError ? `HTTP ${error.status}: ${error.message}` : error instanceof Error ? error.message : 'Command dispatch failed';
    return {
      ok: false,
      message: `${def.id}: ${message}. Result may be uncertain if the upstream received the request.`,
      lifecycle: 'uncertain',
      commandId: def.id,
      verification: 'not_supported',
    };
  }
}
