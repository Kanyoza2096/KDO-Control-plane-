import { useCallback, useMemo } from 'react';
import { api } from '../../lib/apiClient';
import { useStore } from '../../store/useStore';
import { useDirectorSource, type DirectorSource } from './useDirectorSource';

function asRecord(value: unknown): Record<string, any> | null {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, any> : null;
}

function text(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

function num(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function rowsFrom(payload: any, keys: string[]): any[] | null {
  if (Array.isArray(payload)) return payload;
  const record = asRecord(payload);
  if (!record) return null;
  const data = asRecord(record.data);
  for (const key of keys) {
    const value = record[key] ?? data?.[key];
    if (Array.isArray(value)) return value;
    if (value && typeof value === 'object') {
      return Object.entries(value).map(([id, item]) => item && typeof item === 'object' ? { id, ...item } : { id, value: item });
    }
  }
  return null;
}

function stamp(value: any): number | null {
  const raw = value?.executed_at ?? value?.completed_at ?? value?.occurred_at ?? value?.timestamp ?? value?.created_at ?? value?.createdAt ?? value?.observed_at ?? value?.detected_at ?? value?.updated_at ?? value?.updatedAt;
  if (typeof raw === 'number' && Number.isFinite(raw)) return raw > 0 && raw < 100_000_000_000 ? raw * 1000 : raw;
  if (typeof raw !== 'string' || !raw.trim()) return null;
  const parsed = Date.parse(raw);
  return Number.isFinite(parsed) ? parsed : null;
}

export interface MissionRow {
  id: string;
  status: string | null;
  phase: string | null;
  version: number | string | null;
  planId: string | null;
  raw: any;
}

export interface DecisionRow {
  id: string;
  title: string;
  status: string | null;
  outcome: string | null;
  actor: string | null;
  at: number | null;
  raw: any;
}

export interface TaskRow {
  id: string;
  missionId: string | null;
  status: string | null;
  description: string | null;
  at: number | null;
  raw: any;
}

export interface AlertRow {
  id: string;
  title: string;
  severity: string | null;
  status: string | null;
  at: number | null;
  raw: any;
}

export interface EngineRow {
  id: string;
  status: string | null;
  capability: string | null;
  lastSeen: string | null;
  taskCount: number | null;
  agentCount: number | null;
  raw: any;
}

export interface CapabilityRow {
  id: string;
  status: string | null;
  authority: string | null;
  raw: any;
}

export interface TransactionRow {
  id: string;
  commandId: string;
  phase: string | null;
  verification: string | null;
  actor: string | null;
  at: number | null;
  raw: any;
}

export interface ApprovalRow {
  id: string;
  title: string;
  status: string | null;
  at: number | null;
  raw: any;
}

export interface AttentionItem {
  id: string;
  kind: 'APPROVAL' | 'RISK' | 'DECISION' | 'ALERT' | 'EVIDENCE';
  severity: 'critical' | 'warning' | 'info';
  title: string;
  detail: string;
  at: number | null;
  source: string;
}

const extractSituation = (payload: any) => asRecord(payload);
const extractMeta = (payload: any) => asRecord(payload?.status ?? payload?.data?.status ?? payload);
const extractHealth = (payload: any) => asRecord(payload);
const extractDiagnostics = (payload: any) => asRecord(payload);
const extractDecisionContext = (payload: any) => asRecord(payload);
const extractGuardian = (payload: any) => asRecord(payload?.guardian ?? payload?.data?.guardian ?? payload);

const extractMissions = (payload: any): MissionRow[] | null => {
  const rows = rowsFrom(payload, ['missions', 'items', 'results']);
  if (rows === null) return null;
  return rows.map((row, index) => ({
    id: text(row?.mission_id ?? row?.missionId ?? row?.id) ?? `mission-${index + 1}`,
    status: text(row?.status ?? row?.mission_status),
    phase: text(row?.phase ?? row?.mission_phase),
    version: num(row?.version ?? row?.mission_version) ?? text(row?.version ?? row?.mission_version),
    planId: text(row?.plan_id ?? row?.planId),
    raw: row,
  }));
};

const extractDecisions = (payload: any): DecisionRow[] | null => {
  const rows = rowsFrom(payload, ['decisions', 'items', 'results']);
  if (rows === null) return null;
  return rows.map((row, index) => ({
    id: text(row?.decision_id ?? row?.id) ?? `decision-${index + 1}`,
    title: text(row?.title ?? row?.decision_text ?? row?.decision ?? row?.action) ?? `Decision ${index + 1}`,
    status: text(row?.status),
    outcome: text(row?.outcome),
    actor: text(row?.actor ?? row?.source ?? row?.engine),
    at: stamp(row),
    raw: row,
  }));
};

const extractTasks = (payload: any): TaskRow[] | null => {
  const rows = rowsFrom(payload, ['tasks', 'items', 'results']);
  if (rows === null) return null;
  return rows.map((row, index) => ({
    id: text(row?.id ?? row?.task_id) ?? `task-${index + 1}`,
    missionId: text(row?.mission_id ?? row?.missionId),
    status: text(row?.status),
    description: text(row?.description ?? row?.objective ?? row?.reason),
    at: stamp(row),
    raw: row,
  }));
};

const extractAlerts = (payload: any): AlertRow[] | null => {
  const rows = rowsFrom(payload, ['alerts', 'items', 'results']);
  if (rows === null) return null;
  return rows.map((row, index) => ({
    id: text(row?.alert_id ?? row?.id) ?? `alert-${index + 1}`,
    title: text(row?.title ?? row?.message ?? row?.alert ?? row?.kind) ?? `Alert ${index + 1}`,
    severity: text(row?.severity ?? row?.level ?? row?.status),
    status: text(row?.status),
    at: stamp(row),
    raw: row,
  }));
};

const extractEngines = (payload: any): EngineRow[] | null => {
  const rows = rowsFrom(payload, ['engines', 'items', 'results']);
  if (rows === null) return null;
  return rows.map((row, index) => ({
    id: text(row?.engine_id ?? row?.id ?? row?.name) ?? `engine-${index + 1}`,
    status: text(row?.status ?? row?.health),
    capability: text(row?.capability ?? row?.role),
    lastSeen: text(row?.last_seen ?? row?.lastSeen ?? row?.updated_at ?? row?.updatedAt),
    taskCount: num(row?.task_count ?? row?.taskCount ?? row?.tasks),
    agentCount: num(row?.agent_count ?? row?.agentCount ?? row?.agents),
    raw: row,
  }));
};

const extractCapabilities = (payload: any): CapabilityRow[] | null => {
  const rows = rowsFrom(payload, ['capabilities', 'items', 'results']);
  if (rows === null) return null;
  return rows.map((row, index) => ({
    id: text(row?.capability ?? row?.name ?? row?.id) ?? `capability-${index + 1}`,
    status: text(row?.status ?? row?.state),
    authority: text(row?.authority ?? row?.mode),
    raw: row,
  }));
};

const extractTransactions = (payload: any): TransactionRow[] | null => {
  const rows = rowsFrom(payload, ['transactions', 'items', 'results']);
  if (rows === null) return null;
  return rows.map((row, index) => ({
    id: text(row?.transactionId ?? row?.transaction_id ?? row?.id) ?? `transaction-${index + 1}`,
    commandId: text(row?.commandId ?? row?.command_id) ?? 'Governed command',
    phase: text(row?.phase ?? row?.status),
    verification: text(row?.verification?.outcome ?? row?.verification_outcome ?? row?.verification),
    actor: text(row?.actorId ?? row?.actor_id ?? row?.actor),
    at: stamp(row),
    raw: row,
  }));
};

const extractApprovals = (payload: any): ApprovalRow[] | null => {
  const rows = rowsFrom(payload, ['approvals', 'items', 'results']);
  if (rows === null) return null;
  return rows.map((row, index) => ({
    id: text(row?.approval_id ?? row?.id) ?? `approval-${index + 1}`,
    title: text(row?.title ?? row?.description ?? row?.action ?? row?.task_id) ?? `Approval ${index + 1}`,
    status: text(row?.status),
    at: stamp(row),
    raw: row,
  }));
};

export const DIRECTOR_LOADERS = {
  situation: () => api.getCommandCenterSituation('workspace'),
  meta: () => api.getDirectorMetaStatus(),
  health: () => api.getDirectorHealth(),
  missions: () => api.getDirectorMissions(50, 0),
  decisions: () => api.getDirectorDecisions(30),
  tasks: () => api.getDirectorTasks(),
  alerts: () => api.getDirectorAlerts(30),
  diagnostics: () => api.getDirectorDiagnostics(),
  guardian: () => api.getCommandAuthorityGuardian(),
  transactions: () => api.getRecentCommandTransactions(30),
  approvals: () => api.getDirectorApprovals(),
  engines: () => api.getDirectorEngines(),
  capabilities: () => api.getDirectorCapabilities(),
  decisionContext: () => api.getDirectorDecisionContext(300),
} as const;

export type DirectorSourceKey = keyof typeof DIRECTOR_LOADERS;

const EXTRACTORS: { [K in DirectorSourceKey]: (payload: any) => any } = {
  situation: extractSituation,
  meta: extractMeta,
  health: extractHealth,
  missions: extractMissions,
  decisions: extractDecisions,
  tasks: extractTasks,
  alerts: extractAlerts,
  diagnostics: extractDiagnostics,
  guardian: extractGuardian,
  transactions: extractTransactions,
  approvals: extractApprovals,
  engines: extractEngines,
  capabilities: extractCapabilities,
  decisionContext: extractDecisionContext,
};

const LABELS: Record<DirectorSourceKey, string> = {
  situation: 'Situation aggregate',
  meta: 'Meta Engine status',
  health: 'Director health',
  missions: 'Mission index',
  decisions: 'Decision ledger',
  tasks: 'Director tasks',
  alerts: 'Director alerts',
  diagnostics: 'Diagnostics',
  guardian: 'Authority guardian',
  transactions: 'Command transactions',
  approvals: 'Director approvals',
  engines: 'Engine roster',
  capabilities: 'Capability registry',
  decisionContext: 'Decision context',
};

export function postureFromMeta(source: DirectorSource<any>): {
  label: 'HEALTHY' | 'DEGRADED' | 'CRITICAL' | 'IDLE' | 'STALE' | 'UNKNOWN';
  tone: 'healthy' | 'degraded' | 'critical' | 'idle' | 'stale' | 'unknown';
  detail: string;
} {
  if (source.state !== 'OBSERVED' && source.state !== 'STALE') {
    return { label: 'UNKNOWN', tone: 'unknown', detail: 'Meta Engine status has not been observed.' };
  }
  const raw = String(source.data?.overall ?? source.data?.status ?? '').toLowerCase();
  if (source.state === 'STALE') {
    return { label: 'STALE', tone: 'stale', detail: `Meta Engine last reported ${raw || 'an unspecified status'} outside the freshness budget; this is not current health.` };
  }
  if (['healthy', 'nominal', 'ok', 'running'].includes(raw)) return { label: 'HEALTHY', tone: 'healthy', detail: 'Meta Engine reports a healthy overall status.' };
  if (['degraded', 'warning', 'partial'].includes(raw)) return { label: 'DEGRADED', tone: 'degraded', detail: 'Meta Engine reports a degraded overall status.' };
  if (['critical', 'failed', 'down'].includes(raw)) return { label: 'CRITICAL', tone: 'critical', detail: 'Meta Engine reports a critical overall status.' };
  if (['idle', 'stopped'].includes(raw)) return { label: 'IDLE', tone: 'idle', detail: 'Meta Engine reports an idle state.' };
  return { label: 'UNKNOWN', tone: 'unknown', detail: 'Meta Engine status is present but not in a recognised health vocabulary.' };
}

function severityRank(value: AttentionItem['severity']): number {
  return value === 'critical' ? 0 : value === 'warning' ? 1 : 2;
}

export function deriveAttention(
  tasks: TaskRow[] | null,
  decisions: DecisionRow[] | null,
  alerts: AlertRow[] | null,
  diagnostics: any | null,
  degradedSources: number,
): AttentionItem[] | null {
  if (tasks === null && decisions === null && alerts === null && diagnostics === null) return null;
  const items: AttentionItem[] = [];
  const approvalStates = new Set(['approval', 'approval_required', 'awaiting_approval', 'pending_approval']);
  for (const task of tasks ?? []) {
    const status = String(task.status ?? '').toLowerCase();
    if (approvalStates.has(status)) {
      items.push({
        id: `approval-${task.id}`,
        kind: 'APPROVAL',
        severity: 'warning',
        title: `Task ${task.id} awaits approval`,
        detail: task.description ?? 'The task is in an explicit approval state. Approval remains a governed operator transition.',
        at: task.at,
        source: 'Director tasks',
      });
    } else if (['failed', 'blocked', 'ineffective', 'uncertain'].includes(status)) {
      items.push({
        id: `task-${task.id}`,
        kind: 'RISK',
        severity: status === 'failed' || status === 'blocked' ? 'critical' : 'warning',
        title: `Task ${task.id} needs review`,
        detail: task.description ?? `Observed task status: ${status}.`,
        at: task.at,
        source: 'Director tasks',
      });
    }
  }
  for (const alert of alerts ?? []) {
    const raw = String(alert.severity ?? alert.status ?? '').toLowerCase();
    const severity: AttentionItem['severity'] = ['critical', 'failed', 'error', 'down'].includes(raw) ? 'critical' : ['warning', 'degraded', 'pending'].includes(raw) ? 'warning' : 'info';
    items.push({
      id: `alert-${alert.id}`,
      kind: 'ALERT',
      severity,
      title: alert.title,
      detail: `Observed alert severity: ${alert.severity ?? alert.status ?? 'not supplied'}.`,
      at: alert.at,
      source: 'Director alerts',
    });
  }
  for (const decision of decisions ?? []) {
    const raw = String(decision.status ?? decision.outcome ?? '').toLowerCase();
    if (['pending', 'awaiting', 'awaiting_decision', 'blocked', 'failed', 'uncertain'].includes(raw)) {
      items.push({
        id: `decision-${decision.id}`,
        kind: 'DECISION',
        severity: ['blocked', 'failed'].includes(raw) ? 'critical' : 'warning',
        title: decision.title,
        detail: `Observed decision status: ${decision.status ?? decision.outcome ?? 'not supplied'}.`,
        at: decision.at,
        source: 'Decision ledger',
      });
    }
  }
  const rootCause = diagnostics?.root_cause ?? diagnostics?.rootCause;
  if (rootCause) {
    items.push({
      id: 'diagnostic-root-cause',
      kind: 'RISK',
      severity: 'critical',
      title: 'Active root cause reported by diagnostics',
      detail: typeof rootCause === 'string' ? rootCause : 'Diagnostics returned a root-cause record. Open diagnostics for the source payload.',
      at: stamp(diagnostics),
      source: 'Director diagnostics',
    });
  }
  if (degradedSources > 0) {
    items.push({
      id: 'degraded-sources',
      kind: 'EVIDENCE',
      severity: 'warning',
      title: `${degradedSources} evidence source${degradedSources === 1 ? '' : 's'} degraded`,
      detail: 'At least one source is stale, unavailable or in error. Missing evidence is not treated as a clean state.',
      at: null,
      source: 'Source health',
    });
  }
  return items.sort((a, b) => severityRank(a.severity) - severityRank(b.severity) || (b.at ?? 0) - (a.at ?? 0)).slice(0, 10);
}

export function useDirectorCore() {
  const workspaceId = useStore((state) => state.workspaceId);
  const credentialStatus = useStore((state) => state.credentialStatus);
  const role = useStore((state) => state.operatorRole);
  const scopes = useStore((state) => state.credentialScopes);
  const enabled = credentialStatus === 'active' && Boolean(workspaceId);

  const situation = useDirectorSource({ load: DIRECTOR_LOADERS.situation, extract: EXTRACTORS.situation, enabled, workspaceId, credentialStatus, label: LABELS.situation });
  const meta = useDirectorSource({ load: DIRECTOR_LOADERS.meta, extract: EXTRACTORS.meta, enabled, workspaceId, credentialStatus, label: LABELS.meta });
  const health = useDirectorSource({ load: DIRECTOR_LOADERS.health, extract: EXTRACTORS.health, enabled, workspaceId, credentialStatus, label: LABELS.health });
  const missions = useDirectorSource({ load: DIRECTOR_LOADERS.missions, extract: EXTRACTORS.missions, enabled, workspaceId, credentialStatus, label: LABELS.missions });
  const decisions = useDirectorSource({ load: DIRECTOR_LOADERS.decisions, extract: EXTRACTORS.decisions, enabled, workspaceId, credentialStatus, label: LABELS.decisions });
  const tasks = useDirectorSource({ load: DIRECTOR_LOADERS.tasks, extract: EXTRACTORS.tasks, enabled, workspaceId, credentialStatus, label: LABELS.tasks });
  const alerts = useDirectorSource({ load: DIRECTOR_LOADERS.alerts, extract: EXTRACTORS.alerts, enabled, workspaceId, credentialStatus, label: LABELS.alerts });
  const diagnostics = useDirectorSource({ load: DIRECTOR_LOADERS.diagnostics, extract: EXTRACTORS.diagnostics, enabled, workspaceId, credentialStatus, label: LABELS.diagnostics });
  const guardian = useDirectorSource({ load: DIRECTOR_LOADERS.guardian, extract: EXTRACTORS.guardian, enabled, workspaceId, credentialStatus, label: LABELS.guardian });
  const transactions = useDirectorSource({ load: DIRECTOR_LOADERS.transactions, extract: EXTRACTORS.transactions, enabled, workspaceId, credentialStatus, label: LABELS.transactions });

  const sources = useMemo(() => ({
    situation, meta, health, missions, decisions, tasks, alerts, diagnostics, guardian, transactions,
  }), [situation, meta, health, missions, decisions, tasks, alerts, diagnostics, guardian, transactions]);

  const sourceHealth = useMemo(() => [
    { key: 'situation', label: LABELS.situation, source: situation },
    { key: 'meta', label: LABELS.meta, source: meta },
    { key: 'health', label: LABELS.health, source: health },
    { key: 'missions', label: LABELS.missions, source: missions },
    { key: 'decisions', label: LABELS.decisions, source: decisions },
    { key: 'tasks', label: LABELS.tasks, source: tasks },
    { key: 'alerts', label: LABELS.alerts, source: alerts },
    { key: 'diagnostics', label: LABELS.diagnostics, source: diagnostics },
    { key: 'guardian', label: LABELS.guardian, source: guardian },
    { key: 'transactions', label: LABELS.transactions, source: transactions },
  ], [situation, meta, health, missions, decisions, tasks, alerts, diagnostics, guardian, transactions]);

  const degradedSources = sourceHealth.filter(({ source }) => ['STALE', 'UNAVAILABLE', 'ERROR'].includes(source.state)).length;
  const observedSources = sourceHealth.filter(({ source }) => ['OBSERVED', 'EMPTY', 'STALE'].includes(source.state)).length;
  const refreshing = sourceHealth.some(({ source }) => source.refreshing);
  const observedAt = sourceHealth.reduce<number | null>((latest, { source }) => {
    if (source.observedAt === null) return latest;
    return latest === null ? source.observedAt : Math.max(latest, source.observedAt);
  }, null);
  const posture = postureFromMeta(meta);
  const attention = useMemo(() => deriveAttention(tasks.data, decisions.data, alerts.data, diagnostics.data, degradedSources), [tasks.data, decisions.data, alerts.data, diagnostics.data, degradedSources]);

  const refreshAll = useCallback(() => {
    sourceHealth.forEach(({ source }) => source.refresh());
  }, [sourceHealth]);

  return {
    workspaceId,
    credentialStatus,
    role,
    scopes,
    enabled,
    sources,
    sourceHealth,
    degradedSources,
    observedSources,
    refreshing,
    observedAt,
    posture,
    attention,
    missions: missions.data,
    decisions: decisions.data,
    tasks: tasks.data,
    alerts: alerts.data,
    transactions: transactions.data,
    meta: meta.data,
    diagnostics: diagnostics.data,
    guardian: guardian.data,
    refreshAll,
  };
}

export type DirectorCore = ReturnType<typeof useDirectorCore>;
export { EXTRACTORS, LABELS, stamp, rowsFrom, text, num, asRecord, extractDecisionContext };
