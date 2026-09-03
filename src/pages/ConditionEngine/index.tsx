import { useState, useEffect } from 'react';
import { PageContainer } from '../../components/layout/PageContainer';
import { ConditionHeader } from './ConditionHeader';
import { BrandHealthScores } from './BrandHealthScores';
import { EngagementBaselines } from './EngagementBaselines';
import { TrendAnalysisChart } from './TrendAnalysisChart';
import { ActiveExperimentsTable } from './ActiveExperimentsTable';
import { DecisionHistoryLog } from './DecisionHistoryLog';
import { BrandHealthMetric, EngagementBaseline, ActiveExperiment, DecisionHistoryItem } from './types';
import { api } from '../../lib/apiClient';
import { EnterpriseFilterBar } from '../../components/ui/EnterpriseFilterBar';
import { LiveResourceList } from '../../components/ui/LiveResourceList';
/* __LIVE_RESOURCE_INJECTED__ */

export function ConditionEnginePage() {
  const [brands, setBrands] = useState<BrandHealthMetric[]>([]);
  const [baselines, setBaselines] = useState<EngagementBaseline[]>([]);
  const [experiments, setExperiments] = useState<ActiveExperiment[]>([]);
  const [decisions, setDecisions] = useState<DecisionHistoryItem[]>([]);

  const loadData = async () => {
    try {
      const hRes = await api.getConditionHealth();
      if (hRes?.health) {
        setBrands([
          {
            brandName: 'Kanyoza Platform Primary Brand',
            overallScore: hRes.health.overallScore,
            sentimentScore: hRes.health.sentimentIndex,
            reachScore: hRes.health.reachIndex,
            engagementScore: hRes.health.engagementIndex,
            trend: 'up',
          },
        ]);
      }

      const bRes = await api.getConditionBaselines();
      if (bRes?.baselines) {
        setBaselines(
          bRes.baselines.map((b: any) => ({
            metric: b.metric,
            baselineValue: b.baseline,
            currentValue: b.current,
            variance: b.delta,
            status: 'above',
          }))
        );
      }

      const eRes = await api.getConditionExperiments();
      if (eRes?.experiments) {
        setExperiments(
          eRes.experiments.map((e: any) => ({
            id: e.id,
            experimentName: e.name,
            variantA: e.variantA,
            variantB: e.variantB,
            sampleSize: e.sampleSize,
            conversionDelta: e.conversionDelta,
            status: e.status === 'running' ? 'running' : 'completed',
          }))
        );
      }

      const dRes = await api.getConditionDecisions();
      if (dRes?.decisions) {
        setDecisions(
          dRes.decisions.map((d: any) => ({
            id: d.id,
            timestamp: d.timestamp,
            ruleTrigger: d.condition,
            decision: `${d.action} -> Result: ${d.result}`,
            impactScore: 20,
          }))
        );
      }
    } catch (err) {
      console.error('Error loading condition engine data:', err);
    }
  };

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 5000);
    return () => clearInterval(interval);
  }, []);

  return (
    <PageContainer>

      <LiveResourceList
        queryKey={['condition', 'live']}
        fetcher={() => api.getConditionHealth()}
        listKeys={['items','data']}
        title="Backend records"
        columns={['Name / id', 'Status']}
        emptyHint="Connected endpoint returned no rows — not simulated"
      />

      <ConditionHeader hasData={brands.length > 0 || baselines.length > 0 || experiments.length > 0 || decisions.length > 0} onRefresh={() => void loadData()} />

      <EnterpriseFilterBar searchPlaceholder="Filter condition rules, brand health scores, A/B experiments or decision triggers..." />

      <BrandHealthScores brands={brands} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 space-y-5">
          <TrendAnalysisChart />
          <ActiveExperimentsTable experiments={experiments} />
        </div>

        <div className="space-y-5">
          <EngagementBaselines baselines={baselines} />
          <DecisionHistoryLog decisions={decisions} />
        </div>
      </div>
    </PageContainer>
  );
}
