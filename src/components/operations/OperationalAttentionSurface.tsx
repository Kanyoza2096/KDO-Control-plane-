import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '../../lib/apiClient';
import type { CommandCenterSituation } from '../../lib/commandCenter';
import { approveGovernedTransaction } from '../../lib/controlPlaneCommands';
import { useBackendQuery } from '../../hooks/useBackendQuery';
import { useStore } from '../../store/useStore';
import { useOperatorWorkspaceStore } from '../../store/useOperatorWorkspaceStore';
import { useInvestigationWorkspaceStore } from '../../store/useInvestigationWorkspaceStore';
import {
  buildOperationalAttention,
  type AttentionAction,
  type AttentionSourceInput,
  type AttentionSourceState,
  type OperationalAttentionItem,
} from '../../lib/operationalAttention';
import { OperationalAttentionPanel, type AttentionActionFeedback } from './OperationalAttentionPanel';
import { OperationalCommandComposer } from './OperationalCommandComposer';

interface QueryLike {
  isLoading: boolean;
  isError: boolean;
  isFetching?: boolean;
  data: unknown;
  dataUpdatedAt: number;
  error: unknown;
}

function queryState(query: QueryLike): AttentionSourceState {
  if (query.isLoading) return 'LOADING';
  if (query.isError) return query.data === null || query.data === undefined ? 'ERROR' : 'STALE';
  if (query.data === null || query.data === undefined) return 'UNKNOWN';
  if (query.data && typeof query.data === 'object' && !Array.isArray(query.data)) {
    const root = query.data as Record<string, unknown>;
    if (root.ok === false || (typeof root.error === 'string' && root.error.trim())) return 'ERROR';
  }
  return 'OBSERVED';
}

function queryError(query: QueryLike): string | null {
  if (query.isError) return query.error instanceof Error ? query.error.message : 'Backend read failed';
  if (query.data && typeof query.data === 'object' && !Array.isArray(query.data)) {
    const root = query.data as Record<string, unknown>;
    if (typeof root.error === 'string' && root.error.trim()) return root.error;
  }
  return null;
}

function queryObservedAt(query: QueryLike): string | null {
  return query.dataUpdatedAt > 0 ? new Date(query.dataUpdatedAt).toISOString() : null;
}

function explicitCommandFailure(result: unknown): string | null {
  if (!result || typeof result !== 'object' || Array.isArray(result)) return null;
  const root = result as Record<string, unknown>;
  if (root.ok === false) return typeof root.error === 'string' ? root.error : 'The governed command returned ok=false.';
  if (typeof root.error === 'string' && root.error.trim()) return root.error;
  return null;
}

function missionIdFrom(payload: unknown): string | null {
  if (Array.isArray(payload)) {
    const first = payload[0];
    return first && typeof first === 'object'
      ? String((first as Record<string, unknown>).mission_id ?? (first as Record<string, unknown>).missionId ?? (first as Record<string, unknown>).id ?? '') || null
      : null;
  }
  if (!payload || typeof payload !== 'object') return null;
  const root = payload as Record<string, unknown>;
  const list = Array.isArray(root.missions)
    ? root.missions
    : Array.isArray(root.items)
      ? root.items
      : Array.isArray(root.data)
        ? root.data
        : null;
  if (list) return missionIdFrom(list);
  const data = root.data && typeof root.data === 'object' ? root.data as Record<string, unknown> : null;
  if (data && Array.isArray(data.missions)) return missionIdFrom(data.missions);
  return null;
}

export function OperationalAttentionSurface({ situation }: { situation?: CommandCenterSituation | null }) {
  const role = useStore((s) => s.operatorRole);
  const workspaceId = useStore((s) => s.workspaceId);
  const commandReady = useStore((s) => s.authorityState.commandReady);
  const setCurrentPage = useStore((s) => s.setCurrentPage);
  const openInvestigation = useInvestigationWorkspaceStore((s) => s.openInvestigation);
  const setCommandDraftObjective = useOperatorWorkspaceStore((s) => s.setCommandDraftObjective);

  const transactions = useBackendQuery(['operator-priority', 'approvals'], () => api.getRecentCommandTransactions(24), {
    refetchInterval: 15_000,
    retry: 0,
  });
  const incidents = useBackendQuery(['operator-priority', 'incidents'], () => api.getMetaIncidents(), {
    refetchInterval: 30_000,
    retry: 0,
  });
  const outbox = useBackendQuery(
    ['operator-priority', 'outbox', workspaceId],
    () => (workspaceId ? api.getOutbox(workspaceId, 100) : Promise.resolve(null)),
    { enabled: Boolean(workspaceId), refetchInterval: 30_000, retry: 0 },
  );
  const directorTasks = useBackendQuery(['director', 'mission-tasks'], () => api.getDirectorTasks(), {
    refetchInterval: 20_000,
    retry: 0,
  });
  const directorAlerts = useBackendQuery(['director', 'alerts'], () => api.getDirectorAlerts(20), {
    refetchInterval: 30_000,
    retry: 0,
  });
  const missions = useBackendQuery(['director', 'mission-index'], () => api.getDirectorMissions(100, 0), {
    refetchInterval: 20_000,
    retry: 0,
  });
  const missionId = useMemo(() => missionIdFrom(missions.data), [missions.data]);
  const missionControl = useBackendQuery(
    ['director', 'mission-control', missionId],
    () => (missionId ? api.getDirectorMissionControl(missionId, 100, 300) : Promise.resolve(null)),
    { enabled: Boolean(missionId), refetchInterval: 30_000, retry: 0 },
  );

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [busyActionId, setBusyActionId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<AttentionActionFeedback | null>(null);

  const sources = useMemo<AttentionSourceInput[]>(() => {
    const situationState: AttentionSourceState = situation
      ? String(situation.state ?? '').toUpperCase() === 'LIVE'
        ? 'OBSERVED'
        : String(situation.state ?? '').toUpperCase() === 'DEGRADED'
          ? 'DEGRADED'
          : 'UNKNOWN'
      : 'UNKNOWN';
    return [
      {
        key: 'situation',
        label: 'Situation aggregate',
        path: '/command-center/situation',
        state: situationState,
        data: situation ?? null,
        observedAt: situation?.generatedAt ?? null,
        recordCount: situation ? 1 : null,
      },
      {
        key: 'transactions',
        label: 'Governed transactions',
        path: '/commands/transactions/recent',
        state: queryState(transactions),
        data: transactions.data,
        error: queryError(transactions),
        observedAt: queryObservedAt(transactions),
      },
      {
        key: 'directorTasks',
        label: 'Director tasks',
        path: '/director/tasks',
        state: queryState(directorTasks),
        data: directorTasks.data,
        error: queryError(directorTasks),
        observedAt: queryObservedAt(directorTasks),
      },
      {
        key: 'directorAlerts',
        label: 'Director alerts',
        path: '/director/alerts',
        state: queryState(directorAlerts),
        data: directorAlerts.data,
        error: queryError(directorAlerts),
        observedAt: queryObservedAt(directorAlerts),
      },
      {
        key: 'incidents',
        label: 'Meta incidents',
        path: '/meta/incidents',
        state: queryState(incidents),
        data: incidents.data,
        error: queryError(incidents),
        observedAt: queryObservedAt(incidents),
      },
      {
        key: 'outbox',
        label: 'Outbox reconciliation',
        path: workspaceId ? `/outbox/${workspaceId}` : '/outbox/{workspace}',
        state: workspaceId ? queryState(outbox) : 'UNAVAILABLE',
        data: outbox.data,
        error: workspaceId ? queryError(outbox) : 'Workspace context is required to read the outbox',
        observedAt: workspaceId ? queryObservedAt(outbox) : null,
      },
      {
        key: 'missionControl',
        label: 'Director mission control',
        path: missionId ? `/director/missions/${missionId}/control` : '/director/missions/{mission}/control',
        state: missionId ? queryState(missionControl) : 'UNAVAILABLE',
        data: missionControl.data,
        error: missionId ? queryError(missionControl) : 'No workspace mission was observed',
        observedAt: missionId ? queryObservedAt(missionControl) : null,
        recordCount: missionId && missionControl.data ? 1 : missionId ? 0 : null,
      },
    ];
  }, [
    situation,
    transactions,
    directorTasks,
    directorAlerts,
    incidents,
    outbox,
    missionControl,
    workspaceId,
    missionId,
  ]);

  const projection = useMemo(
    () => buildOperationalAttention({
      sources,
      situation,
      missionControl: missionControl.data,
      missionControlMissionId: missionId,
      role,
      commandReady,
      workspaceId,
    }),
    [sources, situation, missionControl.data, missionId, role, commandReady, workspaceId],
  );

  const loading = transactions.isFetching || incidents.isFetching || directorTasks.isFetching || directorAlerts.isFetching || missions.isFetching || missionControl.isFetching;
  const error = [transactions, incidents, outbox, directorTasks, directorAlerts, missions, missionControl]
    .map(queryError)
    .find((message): message is string => Boolean(message)) ?? null;

  const refreshAll = useCallback(async () => {
    await Promise.all([
      transactions.refetch(),
      incidents.refetch(),
      directorTasks.refetch(),
      directorAlerts.refetch(),
      missions.refetch(),
      ...(missionId ? [missionControl.refetch()] : []),
      ...(workspaceId ? [outbox.refetch()] : []),
    ]);
  }, [transactions, incidents, directorTasks, directorAlerts, missions, missionControl, missionId, workspaceId, outbox]);

  useEffect(() => {
    if (selectedId && !projection.items.some((item) => item.id === selectedId)) setSelectedId(null);
  }, [projection.items, selectedId]);

  const openIntake = (objective: string) => {
    setCommandDraftObjective(objective);
    setCurrentPage('command-intake');
  };

  const handleAction = async (item: OperationalAttentionItem, action: AttentionAction) => {
    if (!action.available) return;
    setBusyActionId(action.id);
    setFeedback(null);
    try {
      if (action.kind === 'approve_transaction') {
        const commandId = action.target.commandId;
        const transactionId = action.target.transactionId;
        if (!commandId || !transactionId) throw new Error('The transaction identifiers are not present in the observed record.');
        const result = await approveGovernedTransaction(commandId, transactionId);
        setFeedback({
          itemId: item.id,
          actionLabel: action.label,
          state: result.ok ? 'SUBMITTED' : 'FAILED',
          message: result.ok
            ? `${result.message}. Approval submitted; this is not execution completion. The refreshed lifecycle shows the next observed state.`
            : result.message,
          at: new Date().toISOString(),
        });
        await refreshAll();
        return;
      }

      if (action.kind === 'approve_director_task' || action.kind === 'reject_director_task') {
        const taskId = action.target.taskId;
        if (!taskId) throw new Error('The Director task identifier is not present in the observed record.');
        const result = action.kind === 'approve_director_task'
          ? await api.approveDirectorTask(taskId)
          : await api.rejectDirectorTask(taskId);
        const failure = explicitCommandFailure(result);
        setFeedback({
          itemId: item.id,
          actionLabel: action.label,
          state: failure ? 'FAILED' : 'RETURNED',
          message: failure
            ? failure
            : result === null || result === undefined
              ? 'The governed command returned no response body. The queue was refreshed; inspect the task state before treating it as complete.'
              : 'The governed command returned a response. The queue was refreshed; this does not independently prove downstream execution.',
          at: new Date().toISOString(),
        });
        await refreshAll();
        return;
      }

      if (action.kind === 'inspect_evidence') {
        openInvestigation({
          kind: 'command',
          id: item.id,
          label: item.title,
          commandId: action.target.commandId,
          transactionId: action.target.transactionId,
          correlationId: action.target.correlationId ?? undefined,
          evidence: {
            source: item.source.path,
            state: item.lifecycle.rawStatus ?? undefined,
            observedAt: item.source.observedAt ?? undefined,
            summary: item.summary,
            facts: item.evidence.facts,
          },
        });
        setFeedback({
          itemId: item.id,
          actionLabel: action.label,
          state: 'RETURNED',
          message: 'Opened the read-only investigation workspace. No command was dispatched.',
          at: new Date().toISOString(),
        });
        return;
      }

      if (action.kind === 'open_page' && action.target.pageId) {
        setCurrentPage(action.target.pageId);
      }
    } catch (cause) {
      setFeedback({
        itemId: item.id,
        actionLabel: action.label,
        state: 'FAILED',
        message: cause instanceof Error ? cause.message : 'The action did not complete.',
        at: new Date().toISOString(),
      });
    } finally {
      setBusyActionId(null);
    }
  };

  return (
    <OperationalAttentionPanel
      projection={projection}
      loading={loading}
      error={error}
      selectedId={selectedId}
      onSelect={setSelectedId}
      onRefresh={() => void refreshAll()}
      onAction={(item, action) => void handleAction(item, action)}
      busyActionId={busyActionId}
      feedback={feedback}
      composer={<OperationalCommandComposer onOpenIntake={openIntake} />}
    />
  );
}
