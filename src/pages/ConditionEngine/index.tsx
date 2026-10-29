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
            brandName: hRes.health.brandName ?? 'Unnamed backend brand',
            overallScore: typeof hRes.health.overallScore === 'number' ? hRes.health.overallScore : null,
            sentimentScore: typeof hRes.health.sentimentIndex === 'number' ? hRes.health.sentimentIndex : null,
            reachScore: typeof hRes.health.reachIndex === 'number' ? hRes.health.reachIndex : null,
            engagementScore: typeof hRes.health.engagementIndex === 'number' ? hRes.health.engagementIndex : null,
            // Use backend value when present; never invent a trend
            trend: ['up', 'down', 'stable'].includes(String(hRes.health.trend)) ? hRes.health.trend : 'unknown',
          },
        ]);
      } else {
        setBrands([]);
      }

      const bRes = await api.getConditionBaselines();
      if (bRes?.baselines) {
        setBaselines(
          bRes.baselines.map((b: any) => ({
            metric: b.metric,
            baselineValue: b.baseline,
            currentValue: b.current,
            variance: b.delta,
            // Prefer backend status; fall back to derived comparison only if needed
            status:
              b.status === 'above' || b.status === 'below' || b.status === 'nominal'
                ? b.status
                : typeof b.current === 'number' && typeof b.baseline === 'number'
                  ? b.current > b.baseline ? 'above' : b.current < b.baseline ? 'below' : 'nominal'
                  : 'unknown',
          }))
        );
      } else {
        setBaselines([]);
      }

      const eRes = await api.getConditionExperiments();
      if (eRes?.experiments) {
        setExperiments(
          eRes.experiments.filter((e: any) => e && (e.id != null || e.experiment_id != null)).map((e: any) => ({
            id: e.id ?? e.experiment_id,
            experimentName: e.name ?? e.title ?? 'Unnamed experiment',
            variantA: e.variantA,
            variantB: e.variantB,
            sampleSize: typeof e.sampleSize === 'number' ? e.sampleSize : null,
            conversionDelta: e.conversionDelta,
            status: ['running', 'completed', 'paused'].includes(String(e.status)) ? e.status : 'unknown',
          }))
        );
      } else {
        setExperiments([]);
      }

      const dRes = await api.getConditionDecisions();
      if (dRes?.decisions) {
        setDecisions(
          dRes.decisions.filter((d: any) => d && (d.id != null || d.decision_id != null)).map((d: any) => ({
            id: d.id ?? d.decision_id,
            timestamp: d.timestamp,
            ruleTrigger: d.condition,
            decision: `${d.action} -> Result: ${d.result}`,
            // Never invent an impact score
            impactScore: typeof d.impactScore === 'number' ? d.impactScore : null,
          }))
        );
      } else {
        setDecisions([]);
      }
    } catch (err) {
      console.error('Error loading condition engine data:', err);
      // Failed refresh must not leave old values presented as current.
      setBrands([]);
      setBaselines([]);
      setExperiments([]);
      setDecisions([]);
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
        listKeys={['items', 'data']}
        title="Backend records"
        columns={['Name / id', 'Status']}
        emptyHint="Connected endpoint returned no rows — not simulated"
      />

      <ConditionHeader
        hasData={
          brands.length > 0 ||
          baselines.length > 0 ||
          experiments.length > 0 ||
          decisions.length > 0
        }
        onRefresh={() => void loadData()}
      />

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
