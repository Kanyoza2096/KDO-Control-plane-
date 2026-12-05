import { useCallback, useEffect, useState } from 'react';
import { PageContainer } from '../../components/layout/PageContainer';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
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
import { RefreshCw, AlertTriangle, Database } from 'lucide-react';

function recordsFrom(response: any, key: string): any[] {
  const candidates = [response?.[key], response?.data?.[key]];
  const value = candidates.find(Array.isArray);
  if (!value) throw new Error(`Backend response did not contain the expected ${key} array`);
  return value;
}
function numberOrNull(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}
function textOrEmpty(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

export function ContentEnginePage() {
  const { showToast, workspaceId, contentConversationHandoff, setContentConversationHandoff } = useStore();
  const [conversationBrief, setConversationBrief] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [draftingCandidateId, setDraftingCandidateId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [lastLoadedAt, setLastLoadedAt] = useState<string | null>(null);
  const [candidates, setCandidates] = useState<TopicCandidate[]>([]);
  const [queue, setQueue] = useState<PublishingQueueItem[]>([]);

  const loadData = useCallback(async () => {
    if (!workspaceId) {
      setCandidates([]);
      setQueue([]);
      setLoadError('Select a workspace to load its content candidates and publishing queue.');
      return;
    }
    setIsLoading(true);
    setLoadError(null);
    try {
      const [candRes, qRes] = await Promise.all([api.getContentCandidates(), api.getContentQueue()]);
      const candidateRows = recordsFrom(candRes, 'candidates');
      const queueRows = recordsFrom(qRes, 'queue');
      setCandidates(candidateRows.map((c: any) => ({
        id: textOrEmpty(c?.id ?? c?.candidate_id),
        topic: textOrEmpty(c?.topic ?? c?.title) || 'Untitled candidate',
        // Keep backend units and meaning intact; do not turn a score into an invented reach estimate.
        predictedEngagement: numberOrNull(c?.engagementPred ?? c?.predicted_engagement),
        qualityScore: numberOrNull(c?.qualityScore ?? c?.quality_score),
        viralScore: numberOrNull(c?.viralScore ?? c?.viral_score),
        category: textOrEmpty(c?.theme ?? c?.category) || null,
        suggestedByAI: c?.generated_by === 'ai' || c?.source === 'ai' || c?.suggested_by === 'ai',
      })));
      setQueue(queueRows.map((q: any) => {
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
        };
      }));
      setLastLoadedAt(new Date().toISOString());
    } catch (err: any) {
      setLoadError(err?.message || 'Content resources could not be loaded.');
      // Clear stale records after a failed refresh so the page does not imply they are current.
      setCandidates([]);
      setQueue([]);
    } finally {
      setIsLoading(false);
    }
  }, [workspaceId]);

  useEffect(() => { void loadData(); }, [loadData]);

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
      await loadData();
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
      await loadData();
      showToast(result.lifecycle === 'completed' && result.verification === 'verified'
        ? 'Draft creation verified by the backend'
        : 'Draft request acknowledged; authoritative verification is pending');
      return result;
    } finally {
      setDraftingCandidateId(null);
    }
  };

  return (
    <PageContainer>
      <LiveResourceList queryKey={['content', 'live']} fetcher={() => api.getBotStatus()} listKeys={['items', 'data']} title="Backend content service status" columns={['Name / id', 'Status']} emptyHint="The endpoint returned no rows." />
      <ContentHeader />
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-slate-950/50 p-3">
        <div className="flex items-center gap-2 text-xs font-mono text-slate-400"><Database className="h-4 w-4 text-cyan-400"/>Workspace: <span className="text-slate-200">{workspaceId || 'not selected'}</span>{lastLoadedAt && <span>· Last loaded {new Date(lastLoadedAt).toLocaleTimeString()}</span>}</div>
        <Button variant="outline" disabled={isLoading} onClick={() => void loadData()} leftIcon={<RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />}>{isLoading ? 'Refreshing…' : 'Refresh content data'}</Button>
      </div>
      {loadError && <Card variant="glass" className="flex items-start gap-3 border border-amber-500/20 p-4"><AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400"/><div><p className="font-semibold text-amber-200">Content data unavailable</p><p className="mt-1 text-sm text-slate-400">{loadError}</p></div></Card>}
      <EnterpriseFilterBar searchPlaceholder="Filter content topics, backend-provided scores, publishing queues or channels…" />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <TopicCandidatesList candidates={candidates} onCreateDraft={handleCreateDraft} busyCandidateId={draftingCandidateId} />
          <PublishingQueueTable queue={queue} />
        </div>
        <div><AITopicGeneratorCard onGenerate={handleGenerateTopic} isGenerating={isGenerating} initialPrompt={conversationBrief} /></div>
      </div>
    </PageContainer>
  );
}
