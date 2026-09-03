import { useState, useEffect } from 'react';
import { PageContainer } from '../../components/layout/PageContainer';
import { useStore } from '../../store/useStore';
import { ContentHeader } from './ContentHeader';
import { TopicCandidatesList } from './TopicCandidatesList';
import { AITopicGeneratorCard } from './AITopicGeneratorCard';
import { PublishingQueueTable } from './PublishingQueueTable';
import { TopicCandidate, PublishingQueueItem } from './types';
import { api } from '../../lib/apiClient';
import { EnterpriseFilterBar } from '../../components/ui/EnterpriseFilterBar';
import { LiveResourceList } from '../../components/ui/LiveResourceList';
/* __LIVE_RESOURCE_INJECTED__ */

export function ContentEnginePage() {
  const { showToast } = useStore();
  const [isGenerating, setIsGenerating] = useState(false);
  const [candidates, setCandidates] = useState<TopicCandidate[]>([]);
  const [queue, setQueue] = useState<PublishingQueueItem[]>([]);

  const loadData = async () => {
    try {
      const candRes = await api.getContentCandidates();
      if (candRes?.candidates) {
        setCandidates(
          candRes.candidates.map((c: any) => ({
            id: c.id,
            topic: c.topic,
            predictedEngagement: `${c.engagementPred * 1000} Est. Reach`,
            qualityScore: c.qualityScore,
            viralScore: c.viralScore,
            category: c.theme || 'Tech Article',
            suggestedByAI: true,
          }))
        );
      }

      const qRes = await api.getContentQueue();
      if (qRes?.queue) {
        setQueue(
          qRes.queue.map((q: any) => ({
            id: q.id,
            title: q.topic,
            channel: q.channel,
            scheduledTime: q.scheduledTime,
            status: q.status === 'PUBLISHED' ? 'published' : 'queued',
            qualityScore: 94,
          }))
        );
      }
    } catch (err) {
      console.error('Error fetching content engine data:', err);
    }
  };

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleGenerateTopic = async (prompt: string) => {
    setIsGenerating(true);
    try {
      await api.generateTopicCandidate(prompt, 'architecture');
      await loadData();
      showToast('New AI topic candidate synthesized by Multimodal Content Engine');
    } catch (err: any) {
      showToast(`Topic synthesis failed: ${err.message}`);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleAddToQueue = async (candidate: TopicCandidate) => {
    try {
      await api.publishContentTopic(candidate.id);
      await loadData();
      showToast(`Topic "${candidate.topic.slice(0, 30)}..." queued for publishing by engine.`);
    } catch (err: any) {
      showToast(`Failed to queue topic: ${err.message}`);
    }
  };

  const handleDispatchNow = async (id: string) => {
    try {
      await api.publishContentTopic(id);
      await loadData();
      showToast(`Content item ${id} immediately dispatched by Content Engine.`);
    } catch (err: any) {
      showToast(`Failed to dispatch: ${err.message}`);
    }
  };

  return (
    <PageContainer>

      <LiveResourceList
        queryKey={['content', 'live']}
        fetcher={() => api.getBotStatus()}
        listKeys={['items','data']}
        title="Backend records"
        columns={['Name / id', 'Status']}
        emptyHint="Connected endpoint returned no rows — not simulated"
      />

      <ContentHeader />

      <EnterpriseFilterBar searchPlaceholder="Filter content topics, viral prediction scores, publishing queues or channels..." />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 space-y-5">
          <TopicCandidatesList candidates={candidates} onAddToQueue={handleAddToQueue} />
          <PublishingQueueTable queue={queue} onDispatchNow={handleDispatchNow} />
        </div>

        <div>
          <AITopicGeneratorCard onGenerate={handleGenerateTopic} isGenerating={isGenerating} />
        </div>
      </div>
    </PageContainer>
  );
}
