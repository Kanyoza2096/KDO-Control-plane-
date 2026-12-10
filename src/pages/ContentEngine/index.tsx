import { useCallback, useEffect, useMemo, useState } from 'react';
import { PageContainer } from '../../components/layout/PageContainer';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { AwaitingTelemetry } from '../../components/ui/AwaitingTelemetry';
import { SourceReadout } from '../../components/system/SourceReadout';
import { useStore } from '../../store/useStore';
import { ContentHeader } from './ContentHeader';
import { TopicCandidatesList } from './TopicCandidatesList';
import { AITopicGeneratorCard } from './AITopicGeneratorCard';
import { PublishingQueueTable } from './PublishingQueueTable';
import { TopicCandidate, PublishingQueueItem } from './types';
import { api } from '../../lib/apiClient';
import { runGovernedCommand, type CommandRunResult } from '../../lib/controlPlaneCommands';
import { EnterpriseFilterBar } from '../../components/ui/EnterpriseFilterBar';
import { LiveResourceList } from '../../components/ui/LiveResourceList';
import { deriveSourceState, readCollection, type SourceState } from '../../lib/sourceState';
import { RefreshCw, AlertTriangle, Database } from 'lucide-react';
import { useBackendQuery } from '../../hooks/useBackendQuery';

function numberOrNull(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}
function textOrEmpty(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function sourceDetail(state: SourceState, error?: string): string | undefined {
  if (state === 'ERROR') return error || 'The backend response did not contain the expected collection.';
  if (state === 'STALE') return 'Refresh failed; the last successful collection is retained and may be stale.';
  if (state === 'UNAVAILABLE') return 'Select a workspace and verify the content service is reachable.';
  if (state === 'EMPTY') return 'The backend returned an empty collection. No records are simulated.';
  return undefined;
}

export function ContentEnginePage() {
  const { showToast, workspaceId, contentConversationHandoff, setContentConversationHandoff } = useStore();
  const [conversationBrief, setConversationBrief] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [draftingCandidateId, setDraftingCandidateId] = useState<string | null>(null);

  const candidatesQ = useBackendQuery(
    ['content', 'candidates'],
    () => api.getContentCandidates(),
    { enabled: Boolean(workspaceId), refetchInterval: false }
  );
  const queueQ = useBackendQuery(
    ['content', 'queue'],
    () => api.getContentQueue(),
    { enabled: Boolean(workspaceId), refetchInterval: false }
  );

  const candidateRows = useMemo(
    () => readCollection(candidatesQ.data, ['candidates']),
    [candidatesQ.data]
  );
  const queueRows = useMemo(
    () => readCollection(queueQ.data, ['queue']),
    [queueQ.data]
  );

  const candidateState = deriveSourceState({
    enabled: Boolean(workspaceId),
    isLoading: candidatesQ.isLoading,
    isError: candidatesQ.isError,
    hasData: candidatesQ.data != null,
    count: candidateRows?.length ?? null,
    shapeValid: candidatesQ.data == null ? undefined : candidateRows !== null,
  });
  const queueState = deriveSourceState({
    enabled: Boolean(workspaceId),
    isLoading: queueQ.isLoading,
    isError: queueQ.isError,
    hasData: queueQ.data != null,
    count: queueRows?.length ?? null,
    shapeValid: queueQ.data == null ? undefined : queueRows !== null,
  });

  const { candidates, omittedCandidates } = useMemo(() => {
    const mapped = (candidateRows ?? []).map((c: any) => ({
      id: textOrEmpty(c?.id ?? c?.candidate_id),
      topic: textOrEmpty(c?.topic ?? c?.title) || 'Untitled candidate',
      // Keep backend units and meaning intact; do not turn a score into an invented reach estimate.
      predictedEngagement: numberOrNull(c?.engagementPred ?? c?.predicted_engagement),
      qualityScore: numberOrNull(c?.qualityScore ?? c?.quality_score),
      viralScore: numberOrNull(c?.viralScore ?? c?.viral_score),
      category: textOrEmpty(c?.theme ?? c?.category) || null,
      suggestedByAI: c?.generated_by === 'ai' || c?.source === 'ai' || c?.suggested_by === 'ai',
    } satisfies TopicCandidate));
    const identified = mapped.filter((candidate) => candidate.id);
    return { candidates: identified, omittedCandidates: mapped.length - identified.length };
  }, [candidateRows]);

  const { queue, omittedQueue } = useMemo(() => {
    const mapped = (queueRows ?? []).map((q: any) => {
      const rawStatus = String(q?.status ?? q?.state ?? '').toLowerCase();
      const status: PublishingQueueItem['status'] = rawStatus === 'published' ? 'published'
        : ['queued', 'scheduled', 'pending'].includes(rawStatus) ? 'queued'
          : ['publishing', 'processing'].includes(rawStatus) ? 'publishing' : 'unknown';
      return {
        id: textOrEmpty(q?.id ?? q?.queue_id),
        title: textOrEmpty(q?.topic ?? q?.title) || 'Untitled content',
        channel: textOrEmpty(q?.channel ?? q?.platform) || 'Not provided',
        scheduledTime: textOrEmpty(q?.scheduledTime ?? q?.scheduled_at ?? q?.scheduled_for) || null,
        status,
        qualityScore: numberOrNull(q?.qualityScore ?? q?.quality_score),
      } satisfies PublishingQueueItem;
    });
    const identified = mapped.filter((item) => item.id);
    return { queue: identified, omittedQueue: mapped.length - identified.length };
  }, [queueRows]);

  const refreshAll = useCallback(async () => {
    await Promise.all([candidatesQ.refetch(), queueQ.refetch()]);
  }, [candidatesQ.refetch, queueQ.refetch]);

  useEffect(() => {
    if (!contentConversationHandoff?.instruction) return;
    setConversationBrief(contentConversationHandoff.instruction);
    setContentConversationHandoff(null);
  }, [contentConversationHandoff, setContentConversationHandoff]);

  const handleGenerateTopic = async (prompt: string) => {
    setIsGenerating(true);
    try {
      if (!workspaceId) throw new Error('No workspace selected');
      const result = await runGovernedCommand('content.candidate.stage', { prompt, category: 'architecture', workspace_id: workspaceId });
      if (!result.ok) throw new Error(result.message);
      await refreshAll();
      showToast('Content candidate staging request accepted by the backend');
    } catch (err: any) {
      showToast(`Topic staging failed: ${err?.message || 'unknown error'}`);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCreateDraft = async (candidate: TopicCandidate): Promise<CommandRunResult> => {
    if (!workspaceId) throw new Error('Select a workspace before creating a draft');
    if (draftingCandidateId) throw new Error('Another draft request is already in progress');
    setDraftingCandidateId(candidate.id);
    try {
      const result = await runGovernedCommand('posts.create_draft', {
        title: candidate.topic,
        topic: candidate.topic,
        caption: candidate.topic,
        content: candidate.topic,
        category: candidate.category || undefined,
        state: 'draft',
        status: 'draft',
        workspace_id: workspaceId,
      });
      if (!result.ok) throw new Error(result.message);
      await refreshAll();
      showToast(result.lifecycle === 'completed' && result.verification === 'verified'
        ? 'Draft creation verified by the backend'
        : 'Draft request acknowledged; authoritative verification is pending');
      return result;
    } finally {
      setDraftingCandidateId(null);
    }
  };

  const sourceIssue = [candidateState, queueState].some((state) =>
    state === 'ERROR' || state === 'UNAVAILABLE' || state === 'STALE'
  );

  return (
    <PageContainer>
      <LiveResourceList queryKey={['content', 'live']} fetcher={() => api.getBotStatus()} listKeys={['items', 'data']} title="Backend content service status" columns={['Name / id', 'Status']} emptyHint="The endpoint returned no rows." />
      <ContentHeader />
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-slate-950/50 p-3">
        <div className="flex items-center gap-2 text-xs font-mono text-slate-400"><Database className="h-4 w-4 text-cyan-400"/>Workspace: <span className="text-slate-200">{workspaceId || 'not selected'}</span></div>
        <Button variant="outline" disabled={candidatesQ.isFetching || queueQ.isFetching} onClick={() => void refreshAll()} leftIcon={<RefreshCw className={`h-4 w-4 ${candidatesQ.isFetching || queueQ.isFetching ? 'animate-spin' : ''}`} />}>{candidatesQ.isFetching || queueQ.isFetching ? 'Refreshing…' : 'Refresh content data'}</Button>
      </div>

      <div className="grid gap-2 lg:grid-cols-2">
        <SourceReadout label="Content candidates" path="GET /content/candidates" state={candidateState} observedAt={candidatesQ.dataUpdatedAt || null} detail={sourceDetail(candidateState, candidatesQ.error?.message)} />
        <SourceReadout label="Publishing queue" path="GET /content/queue" state={queueState} observedAt={queueQ.dataUpdatedAt || null} detail={sourceDetail(queueState, queueQ.error?.message)} />
      </div>

      {(omittedCandidates > 0 || omittedQueue > 0) && (
        <p role="status" className="rounded-lg border border-amber-400/20 bg-amber-400/5 p-3 text-xs text-amber-200">
          {omittedCandidates + omittedQueue} backend content record(s) omitted because a stable record ID was missing. No synthetic IDs were generated.
        </p>
      )}

      {sourceIssue && (
        <Card variant="glass" className="flex items-start gap-3 border border-amber-500/20 p-4">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400"/>
          <div>
            <p className="font-semibold text-amber-200">One or more content sources need attention</p>
            <p className="mt-1 text-sm text-slate-400">Each source is reported independently. A failed source does not clear the other source, and a retained snapshot is marked stale.</p>
          </div>
        </Card>
      )}

      <EnterpriseFilterBar searchPlaceholder="Filter content topics, backend-provided scores, publishing queues or channels…" />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          {candidateState === 'LOADING' ? (
            <Card variant="glass" className="p-4"><AwaitingTelemetry label="Loading content candidates" /></Card>
          ) : candidateState === 'ERROR' || candidateState === 'UNAVAILABLE' ? (
            <Card variant="glass" className="p-4"><AwaitingTelemetry error={sourceDetail(candidateState, candidatesQ.error?.message)} /></Card>
          ) : candidates.length > 0 ? (
            <TopicCandidatesList candidates={candidates} onCreateDraft={handleCreateDraft} busyCandidateId={draftingCandidateId} />
          ) : (
            <Card variant="glass" className="p-4"><AwaitingTelemetry label="No content candidates" detail="The backend returned an empty candidate collection. No candidates are simulated." /></Card>
          )}

          {queueState === 'LOADING' ? (
            <Card variant="glass" className="p-4"><AwaitingTelemetry label="Loading publishing queue" /></Card>
          ) : queueState === 'ERROR' || queueState === 'UNAVAILABLE' ? (
            <Card variant="glass" className="p-4"><AwaitingTelemetry error={sourceDetail(queueState, queueQ.error?.message)} /></Card>
          ) : queue.length > 0 ? (
            <PublishingQueueTable queue={queue} />
          ) : (
            <Card variant="glass" className="p-4"><AwaitingTelemetry label="No publishing queue records" detail="The backend returned an empty queue collection. Nothing is marked as scheduled or published." /></Card>
          )}
        </div>
        <div><AITopicGeneratorCard onGenerate={handleGenerateTopic} isGenerating={isGenerating} initialPrompt={conversationBrief} /></div>
      </div>
    </PageContainer>
  );
}
