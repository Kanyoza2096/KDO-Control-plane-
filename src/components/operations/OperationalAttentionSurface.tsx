import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '../../lib/apiClient';
import { approveGovernedTransaction } from '../../lib/controlPlaneCommands';
import { useBackendQuery } from '../../hooks/useBackendQuery';
import { useAttentionEventReplay } from '../../hooks/useAttentionEventReplay';
import { useStore } from '../../store/useStore';
import { useOperatorWorkspaceStore } from '../../store/useOperatorWorkspaceStore';
import { useInvestigationWorkspaceStore } from '../../store/useInvestigationWorkspaceStore';
import {
  attentionRoleRank,
  type AttentionAction,
  type AttentionSourceState,
  type OperationalAttentionItem,
  type OperationalAttentionProjection,
} from '../../lib/operationalAttention';
import {
  buildCanonicalProjection,
  classifyCanonicalReadFailure,
  contractFailure,
  mapCanonicalPageState,
  parseOperationalAttentionPage,
  parseOperationalDecisionQueuePage,
  parseOperationalRecommendationPage,
  type OperationalAttentionPage,
  type OperationalDecisionQueuePage,
  type OperationalRecommendationPage,
  type ParseResult,
} from '../../lib/operationalAttentionContract';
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

interface CanonicalRead<T> {
  value: T | null;
  state: AttentionSourceState;
  detail: string | null;
}

/**
 * Read one canonical endpoint without guessing. A failed read keeps any
 * retained snapshot but marks it STALE so decisions stay disabled; a 403 is a
 * permission/gateway-exposure state, never a system failure.
 */
function readCanonical<T extends { state?: string }>(args: {
  query: QueryLike;
  enabled: boolean;
  disabledDetail: string;
  parse: (value: unknown) => ParseResult<T>;
}): CanonicalRead<T> {
  const { query, enabled, disabledDetail, parse } = args;
  if (!enabled) return { value: null, state: 'UNAVAILABLE', detail: disabledDetail };
  if (query.isError) {
    const failure = classifyCanonicalReadFailure(query.error);
    if (query.data !== null && query.data !== undefined) {
      const parsed = parse(query.data);
      if (parsed.ok) return { value: parsed.value, state: 'STALE', detail: failure.detail };
    }
    return { value: null, state: failure.state, detail: failure.detail };
  }
  if (query.data === null || query.data === undefined) {
    return {
      value: null,
      state: query.isLoading ? 'LOADING' : 'UNKNOWN',
      detail: query.isLoading ? null : 'No canonical response was received.',
    };
  }
  const parsed = parse(query.data);
  if (parsed.ok === false) {
    const failure = contractFailure(parsed.reason);
    return { value: null, state: failure.state, detail: failure.detail };
  }
  return { value: parsed.value, state: mapCanonicalPageState(parsed.value.state ?? 'UNKNOWN'), detail: null };
}

function explicitCommandFailure(result: unknown): string | null {
  if (!result || typeof result !== 'object' || Array.isArray(result)) return null;
  const root = result as Record<string, unknown>;
  if (root.ok === false) return typeof root.error === 'string' ? root.error : 'The governed command returned ok=false.';
  if (typeof root.error === 'string' && root.error.trim()) return root.error;
  return null;
}

function combinePages(pages: OperationalAttentionPage[]): OperationalAttentionPage | null {
  if (pages.length === 0) return null;
  const first = pages[0];
  const last = pages[pages.length - 1];
  if (pages.length === 1) return first;
  const seen = new Set<string>();
  const items = pages.flatMap((page) => page.items).filter((item) => {
    if (seen.has(item.itemId)) return false;
    seen.add(item.itemId);
    return true;
  });
  return {
    ...first,
    items,
    pagination: { ...last.pagination, returned: items.length },
  };
}

export function OperationalAttentionSurface() {
  const role = useStore((s) => s.operatorRole);
  const workspaceId = useStore((s) => s.workspaceId);
  const commandReady = useStore((s) => s.authorityState.commandReady);
  const setCurrentPage = useStore((s) => s.setCurrentPage);
  const openInvestigation = useInvestigationWorkspaceStore((s) => s.openInvestigation);
  const setCommandDraftObjective = useOperatorWorkspaceStore((s) => s.setCommandDraftObjective);

  const attention = useBackendQuery(['operational-attention', 'page'], () => api.getOperationalAttention({ limit: 100 }), {
    refetchInterval: 20_000,
    retry: 0,
  });
  const canReadDecisionQueue = attentionRoleRank(role) >= attentionRoleRank('operator');
  const decisionQueue = useBackendQuery(
    ['operational-attention', 'decision-queue'],
    () => api.getOperationalDecisionQueue({ limit: 100 }),
    { enabled: canReadDecisionQueue && Boolean(workspaceId), refetchInterval: 30_000, retry: 0 },
  );
  const recommendations = useBackendQuery(
    ['operational-attention', 'recommendations'],
    () => api.getOperationalRecommendations(50),
    { refetchInterval: 30_000, retry: 0 },
  );

  const pageView = useMemo(() => readCanonical<OperationalAttentionPage>({
    query: attention,
    enabled: true,
    disabledDetail: '',
    parse: parseOperationalAttentionPage,
  }), [attention.data, attention.isError, attention.isLoading, attention.error]);
  const queueEnabled = canReadDecisionQueue && Boolean(workspaceId);
  const queueView = useMemo(() => readCanonical<OperationalDecisionQueuePage>({
    query: decisionQueue,
    enabled: queueEnabled,
    disabledDetail: canReadDecisionQueue
      ? 'Decision queue reads require an authenticated workspace context.'
      : `The decision queue requires operator authority or higher; this session is ${role}. The queue is unavailable, not failed.`,
    parse: parseOperationalDecisionQueuePage,
  }), [decisionQueue.data, decisionQueue.isError, decisionQueue.isLoading, decisionQueue.error, queueEnabled, canReadDecisionQueue, role]);
  const recommendationView = useMemo(() => readCanonical<OperationalRecommendationPage>({
    query: recommendations,
    enabled: true,
    disabledDetail: '',
    parse: parseOperationalRecommendationPage,
  }), [recommendations.data, recommendations.isError, recommendations.isLoading, recommendations.error]);

  const [pages, setPages] = useState<OperationalAttentionPage[]>([]);
  const [loadingMore, setLoadingMore] = useState(false);
  const [moreError, setMoreError] = useState<string | null>(null);

  useEffect(() => {
    if (!pageView.value) {
      setPages([]);
      return;
    }
    // A refreshed head replaces the retained tail: older pages may no longer
    // be current, and showing them would imply freshness the backend did not assert.
    setPages([pageView.value]);
  }, [pageView.value]);

  const combinedPage = useMemo(() => combinePages(pages), [pages]);

  const eventsEnabled = Boolean(workspaceId);
  const { replay, reset: resetEvents } = useAttentionEventReplay({
    enabled: eventsEnabled,
    onSnapshotReset: () => {
      setMoreError(null);
      void attention.refetch();
    },
  });

  const projection = useMemo<OperationalAttentionProjection>(() => buildCanonicalProjection({
    page: combinedPage,
    pageState: pageView.state,
    pageDetail: pageView.detail,
    decisionQueue: queueView.value,
    decisionQueueState: queueView.state,
    decisionQueueDetail: queueView.detail,
    recommendations: recommendationView.value,
    recommendationsState: recommendationView.state,
    recommendationsDetail: recommendationView.detail,
    eventState: replay.state,
    eventDetail: replay.detail,
    role,
    commandReady,
    workspaceId: workspaceId || null,
  }), [
    combinedPage,
    pageView.state,
    pageView.detail,
    queueView.value,
    queueView.state,
    queueView.detail,
    recommendationView.value,
    recommendationView.state,
    recommendationView.detail,
    replay.state,
    replay.detail,
    role,
    commandReady,
    workspaceId,
  ]);

  const loading = attention.isFetching || decisionQueue.isFetching || recommendations.isFetching;
  // Permission and gateway-exposure states are rendered as unavailable sources,
  // never as a system failure. Only failed or retained-stale reads raise the
  // error banner.
  const error = [pageView, queueView, recommendationView]
    .filter((view) => view.state === 'ERROR' || view.state === 'STALE')
    .map((view) => view.detail)
    .find((detail): detail is string => Boolean(detail)) ?? moreError;

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [busyActionId, setBusyActionId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<AttentionActionFeedback | null>(null);

  const refreshAll = useCallback(async () => {
    setMoreError(null);
    resetEvents();
    await Promise.all([
      attention.refetch(),
      canReadDecisionQueue && workspaceId ? decisionQueue.refetch() : Promise.resolve(null),
      recommendations.refetch(),
    ]);
  }, [attention, decisionQueue, recommendations, canReadDecisionQueue, workspaceId, resetEvents]);

  const loadMore = useCallback(async () => {
    const nextCursor = pages[pages.length - 1]?.pagination.nextCursor;
    if (!nextCursor || loadingMore) return;
    setLoadingMore(true);
    setMoreError(null);
    try {
      const raw = await api.getOperationalAttention({ limit: 100, cursor: nextCursor });
      const parsed = parseOperationalAttentionPage(raw);
      if (parsed.ok === false) {
        setMoreError(contractFailure(parsed.reason).detail);
        return;
      }
      setPages((previous) => [...previous, parsed.value]);
    } catch (cause) {
      const failure = classifyCanonicalReadFailure(cause);
      if (failure.kind === 'cursor') {
        setMoreError('The cursor was rejected. The list was reset to the authoritative first page.');
        setPages(pageView.value ? [pageView.value] : []);
      } else {
        setMoreError(failure.detail);
      }
    } finally {
      setLoadingMore(false);
    }
  }, [pages, loadingMore, pageView.value]);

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
      // Retained for canonical records that expose a governed transaction
      // identity. Today's contract exposes decision/intent ids only, so the
      // mapper routes transaction approval to the governed approval desk
      // instead of inventing a transaction id.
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
      pagination={projection.pagination}
      onLoadMore={projection.pagination?.hasMore ? () => void loadMore() : undefined}
      loadingMore={loadingMore}
      composer={<OperationalCommandComposer onOpenIntake={openIntake} />}
    />
  );
}
