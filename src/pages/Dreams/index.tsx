import { useState, useEffect } from 'react';
import { PageContainer } from '../../components/layout/PageContainer';
import { useStore } from '../../store/useStore';
import { DreamsHeader } from './DreamsHeader';
import { DreamsStats } from './DreamsStats';
import { InsightsGeneratedList } from './InsightsGeneratedList';
import { LearningHistoryChart } from './LearningHistoryChart';
import { PatternDiscoveriesGrid } from './PatternDiscoveriesGrid';
import { GeneratedInsight, LearningHistoryPoint, PatternDiscovery } from './types';
import { api } from '../../lib/apiClient';
import { runGovernedCommand } from '../../lib/controlPlaneCommands';
import { EnterpriseFilterBar } from '../../components/ui/EnterpriseFilterBar';
import { LiveResourceList } from '../../components/ui/LiveResourceList';
/* __LIVE_RESOURCE_INJECTED__ */

export function DreamsPage() {
  const { showToast } = useStore();
  const [dreamCount, setDreamCount] = useState<number | null>(null);
  const [lastDreamTime, setLastDreamTime] = useState<string | null>(null);
  const [memoriesGb, setMemoriesGb] = useState<string | number | null>(null);
  const [insights, setInsights] = useState<GeneratedInsight[]>([]);
  const [learningHistory, setLearningHistory] = useState<LearningHistoryPoint[]>([]);
  const [patterns, setPatterns] = useState<PatternDiscovery[]>([]);

  const loadData = async () => {
    try {
      const stRes = await api.getDreamsStatus();
      if (stRes) {
        setDreamCount(stRes.cyclesCompleted || 0);
        setMemoriesGb(stRes.memoriesConsolidated ?? null);
        setLastDreamTime(stRes.lastDreamTime ?? stRes.last_dream_time ?? stRes.updatedAt ?? stRes.updated_at ?? null);
      }

      const insRes = await api.getDreamInsights();
      if (insRes?.insights) {
        setInsights(
          insRes.insights.map((i: any) => ({
            id: i.id,
            category: i.category || 'Performance',
            title: i.title,
            description: i.description,
            confidenceScore: i.score,
            discoveredAt: i.discoveredAt ?? i.discovered_at ?? (stRes?.cyclesCompleted != null ? `Dream Cycle #${stRes.cyclesCompleted}` : '—'),
            applied: i.status === 'APPLIED',
          }))
        );
      }

      const lcRes = await api.getDreamLearningCurve();
      if (lcRes?.learningCurve) {
        setLearningHistory(
          lcRes.learningCurve.map((lc: any) => ({
            cycle: lc.iteration,
            accuracy: lc.accuracy,
            loss: lc.loss,
            memoryConsolidatedMb: Math.floor(lc.accuracy * 10),
          }))
        );
      }

      const patRes = await api.getDreamPatterns();
      if (patRes?.patterns) {
        setPatterns(
          patRes.patterns.map((p: any) => ({
            id: p.id,
            patternName: p.clusterName,
            occurrences: p.sampleCount,
            impact: `Density: ${p.density * 100}%`,
            vectorSimilarity: p.cosineSim,
            tags: ['embeddings', 'cognitive', 'cluster'],
          }))
        );
      }
    } catch (err) {
      console.error('Error fetching dream cognitive data:', err);
    }
  };

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleApplyInsight = async (id: string) => {
    try {
      const result = await runGovernedCommand('dreams.insight.apply', { insight_id: id });
      if (!result.ok) throw new Error(result.message);
      setInsights((prev) =>
        prev.map((i) => (i.id === id ? { ...i, applied: true } : i))
      );
      showToast(`Insight ${id} applied to active AI inference model weights.`);
    } catch (err: any) {
      showToast(`Failed to apply insight: ${err.message}`);
    }
  };

  return (
    <PageContainer>

      <LiveResourceList
        queryKey={['dreams', 'live']}
        fetcher={() => api.getOrganismSleep()}
        listKeys={['items','data']}
        title="Backend records"
        columns={['Name / id', 'Status']}
        emptyHint="Connected endpoint returned no rows — not simulated"
      />

      <DreamsHeader dreamCount={dreamCount} lastDreamTime={lastDreamTime} />

      <EnterpriseFilterBar searchPlaceholder="Filter cognitive dream insights, memory consolidation clusters, or neural heuristics..." />

      <DreamsStats />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 space-y-5">
          <InsightsGeneratedList insights={insights} onApplyInsight={handleApplyInsight} />
          <LearningHistoryChart data={learningHistory} />
        </div>

        <div>
          <PatternDiscoveriesGrid patterns={patterns} />
        </div>
      </div>
    </PageContainer>
  );
}
