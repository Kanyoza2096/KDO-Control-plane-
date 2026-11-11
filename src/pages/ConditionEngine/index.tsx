import { useState, useEffect, useCallback, useMemo } from 'react';
import { PageContainer } from '../../components/layout/PageContainer';
import { ConditionHeader } from './ConditionHeader';
import { BrandHealthScores } from './BrandHealthScores';
import { EngagementBaselines } from './EngagementBaselines';
import { TrendAnalysisChart } from './TrendAnalysisChart';
import { ActiveExperimentsTable } from './ActiveExperimentsTable';
import { DecisionHistoryLog } from './DecisionHistoryLog';
import { BrandHealthMetric, EngagementBaseline, ActiveExperiment, DecisionHistoryItem } from './types';
import { api } from '../../lib/apiClient';
import { LiveResourceList } from '../../components/ui/LiveResourceList';
import { AwaitingTelemetry } from '../../components/ui/AwaitingTelemetry';

function asArray(value: any, key: string): any[] {
  return Array.isArray(value?.[key]) ? value[key] : [];
}

export function ConditionEnginePage() {
  const [brands, setBrands] = useState<BrandHealthMetric[]>([]);
  const [baselines, setBaselines] = useState<EngagementBaseline[]>([]);
  const [experiments, setExperiments] = useState<ActiveExperiment[]>([]);
  const [decisions, setDecisions] = useState<DecisionHistoryItem[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [loadErrors, setLoadErrors] = useState<string[]>([]);
  const [filterText, setFilterText] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const loadData = useCallback(async () => {
    setRefreshing(true);
    const [healthRes, baselineRes, experimentRes, decisionRes] = await Promise.allSettled([
      api.getConditionHealth(),
      api.getConditionBaselines(),
      api.getConditionExperiments(),
      api.getConditionDecisions(),
    ]);
    const errors: string[] = [];

    if (healthRes.status === 'fulfilled' && healthRes.value?.health) {
      const h = healthRes.value.health;
      setBrands([{
        brandName: typeof h.brandName === 'string' && h.brandName.trim() ? h.brandName : 'Unnamed backend brand',
        overallScore: typeof h.overallScore === 'number' ? h.overallScore : null,
        sentimentScore: typeof h.sentimentIndex === 'number' ? h.sentimentIndex : null,
        reachScore: typeof h.reachIndex === 'number' ? h.reachIndex : null,
        engagementScore: typeof h.engagementIndex === 'number' ? h.engagementIndex : null,
        trend: ['up', 'down', 'stable'].includes(String(h.trend)) ? h.trend : 'unknown',
      }]);
    } else {
      setBrands([]);
      if (healthRes.status === 'rejected') errors.push('brand health');
    }

    if (baselineRes.status === 'fulfilled') {
      setBaselines(asArray(baselineRes.value, 'baselines').filter((b: any) => b && typeof b.metric === 'string').map((b: any) => ({
        metric: b.metric,
        baselineValue: b.baseline == null ? '—' : String(b.baseline),
        currentValue: b.current == null ? '—' : String(b.current),
        variance: b.delta == null ? '—' : String(b.delta),
        status: ['above', 'below', 'nominal'].includes(String(b.status))
          ? b.status
          : typeof b.current === 'number' && typeof b.baseline === 'number'
            ? b.current > b.baseline ? 'above' : b.current < b.baseline ? 'below' : 'nominal'
            : 'unknown',
      })));
    } else {
      setBaselines([]);
      errors.push('engagement baselines');
    }

    if (experimentRes.status === 'fulfilled') {
      setExperiments(asArray(experimentRes.value, 'experiments').filter((e: any) => e && (e.id != null || e.experiment_id != null)).map((e: any) => ({
        id: String(e.id ?? e.experiment_id),
        experimentName: String(e.name ?? e.title ?? 'Unnamed experiment'),
        variantA: String(e.variantA ?? '—'),
        variantB: String(e.variantB ?? '—'),
        sampleSize: typeof e.sampleSize === 'number' ? e.sampleSize : null,
        conversionDelta: e.conversionDelta == null ? '—' : String(e.conversionDelta),
        status: ['running', 'completed', 'paused'].includes(String(e.status)) ? e.status : 'unknown',
      })));
    } else {
      setExperiments([]);
      errors.push('experiments');
    }

    if (decisionRes.status === 'fulfilled') {
      setDecisions(asArray(decisionRes.value, 'decisions').filter((d: any) => d && (d.id != null || d.decision_id != null)).map((d: any) => ({
        id: String(d.id ?? d.decision_id),
        timestamp: typeof d.timestamp === 'string' ? d.timestamp : 'UNKNOWN',
        ruleTrigger: typeof d.condition === 'string' ? d.condition : 'UNKNOWN TRIGGER',
        decision: [d.action, d.result].filter((v) => typeof v === 'string' && v.length).join(' → ') || 'Decision detail unavailable',
        impactScore: typeof d.impactScore === 'number' ? d.impactScore : null,
      })));
    } else {
      setDecisions([]);
      errors.push('decision history');
    }

    setLoadErrors(errors);
    setRefreshing(false);
  }, []);

  useEffect(() => {
    void loadData();
    const interval = setInterval(() => void loadData(), 30_000);
    return () => clearInterval(interval);
  }, [loadData]);

  const query = filterText.trim().toLowerCase();
  const filteredBrands = useMemo(() => brands.filter((b) => !query || b.brandName.toLowerCase().includes(query)), [brands, query]);
  const filteredBaselines = useMemo(() => baselines.filter((b) => !query || [b.metric, b.baselineValue, b.currentValue].join(' ').toLowerCase().includes(query)), [baselines, query]);
  const filteredExperiments = useMemo(() => experiments.filter((e) => (!query || [e.experimentName, e.variantA, e.variantB].join(' ').toLowerCase().includes(query)) && (statusFilter === 'all' || e.status === statusFilter)), [experiments, query, statusFilter]);
  const filteredDecisions = useMemo(() => decisions.filter((d) => (!query || [d.ruleTrigger, d.decision, d.timestamp].join(' ').toLowerCase().includes(query)) && (statusFilter === 'all' || (statusFilter === 'unknown' ? d.impactScore == null : true))), [decisions, query, statusFilter]);

  return (
    <PageContainer>
      <div className="elite-condition-page">
        <LiveResourceList
          queryKey={['condition', 'live']}
          fetcher={() => api.getConditionHealth()}
          listKeys={['items', 'data']}
          title="Backend records"
          columns={['Name / id', 'Status']}
          emptyHint="Connected endpoint returned no rows — not simulated"
        />
        <ConditionHeader
          hasData={brands.length > 0 || baselines.length > 0 || experiments.length > 0 || decisions.length > 0}
          onRefresh={() => void loadData()}
          refreshing={refreshing}
          hasError={loadErrors.length > 0}
        />
        <div className="elite-page-filter-row">
          <input value={filterText} onChange={(e) => setFilterText(e.target.value)} placeholder="Search brands, baselines, experiments and decisions…" aria-label="Search condition evidence" />
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} aria-label="Filter condition evidence">
            <option value="all">All evidence</option>
            <option value="running">Running experiments</option>
            <option value="completed">Completed experiments</option>
            <option value="paused">Paused experiments</option>
            <option value="unknown">Unknown impact</option>
          </select>
          <span>{filteredBrands.length + filteredBaselines.length + filteredExperiments.length + filteredDecisions.length} matching records</span>
        </div>
        {loadErrors.length > 0 && <div className="mt-3"><AwaitingTelemetry label="Some condition evidence is unavailable" detail={`Failed sources: ${loadErrors.join(', ')}. Other successful sources remain visible.`} /></div>}
        <BrandHealthScores brands={filteredBrands} />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 space-y-5">
            <TrendAnalysisChart />
            <ActiveExperimentsTable experiments={filteredExperiments} />
          </div>
          <div className="space-y-5">
            <EngagementBaselines baselines={filteredBaselines} />
            <DecisionHistoryLog decisions={filteredDecisions} />
          </div>
        </div>
      </div>
    </PageContainer>
  );
}
