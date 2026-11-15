import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { PageContainer } from '../../components/layout/PageContainer';
import { BentoGrid, BentoItem } from '../../components/layout/BentoGrid';
import { ConditionHeader } from './ConditionHeader';
import { BrandHealthScores } from './BrandHealthScores';
import { EngagementBaselines } from './EngagementBaselines';
import { TrendAnalysisChart } from './TrendAnalysisChart';
import { ActiveExperimentsTable } from './ActiveExperimentsTable';
import { DecisionHistoryLog } from './DecisionHistoryLog';
import { BrandHealthMetric, EngagementBaseline, ActiveExperiment, DecisionHistoryItem } from './types';
import { api } from '../../lib/apiClient';
import { AwaitingTelemetry } from '../../components/ui/AwaitingTelemetry';
import { useStore } from '../../store/useStore';
import { ConditionEvaluatorPanel } from './ConditionEvaluatorPanel';

function responseFailed(value: any): boolean {
  return value?.ok === false || typeof value?.error === 'string';
}

function asArray(value: any, key: string): any[] | null {
  if (Array.isArray(value)) return value;
  if (Array.isArray(value?.[key])) return value[key];
  return Array.isArray(value?.data?.[key]) ? value.data[key] : null;
}

export function ConditionEnginePage() {
  const workspaceId = useStore((state) => state.workspaceId);
  const requestEpoch = useRef(0);
  const pollSequence = useRef(0);
  const [brands, setBrands] = useState<BrandHealthMetric[]>([]);
  const [engineStatus, setEngineStatus] = useState<string | null>(null);
  const [healthConditions, setHealthConditions] = useState<any[]>([]);
  const [baselines, setBaselines] = useState<EngagementBaseline[]>([]);
  const [experiments, setExperiments] = useState<ActiveExperiment[]>([]);
  const [decisions, setDecisions] = useState<DecisionHistoryItem[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [loadErrors, setLoadErrors] = useState<string[]>([]);
  const [lastSuccessfulAt, setLastSuccessfulAt] = useState<string | null>(null);
  const [lastPartialAt, setLastPartialAt] = useState<string | null>(null);
  const [filterText, setFilterText] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const loadData = useCallback(async () => {
    const epoch = requestEpoch.current;
    const sequence = ++pollSequence.current;
    const requestedWorkspace = workspaceId;
    if (!requestedWorkspace) { setLoadErrors(['workspace context']); return; }
    setRefreshing(true);
    const [healthRes, baselineRes, experimentRes, decisionRes] = await Promise.allSettled([
      api.getConditionHealth(),
      api.getConditionBaselines(),
      api.getConditionExperiments(),
      api.getConditionDecisions(),
    ]);
    if (epoch !== requestEpoch.current || sequence !== pollSequence.current || useStore.getState().workspaceId !== requestedWorkspace) return;
    const errors: string[] = [];

    const healthPayload = healthRes.status === 'fulfilled' ? healthRes.value : null;
    const health = healthPayload?.health ?? healthPayload?.data?.health;
    if (healthRes.status === 'fulfilled' && !responseFailed(healthPayload) && typeof healthPayload?.status === 'string') {
      setEngineStatus(healthPayload.status);
      setHealthConditions(Array.isArray(healthPayload.conditions) ? healthPayload.conditions : []);
      if (health && typeof health === 'object' && !Array.isArray(health)) {
        const h = health;
        setBrands([{
          brandName: typeof h.brandName === 'string' && h.brandName.trim() ? h.brandName : 'Unnamed backend brand',
          overallScore: typeof h.overallScore === 'number' ? h.overallScore : null,
          sentimentScore: typeof h.sentimentIndex === 'number' ? h.sentimentIndex : null,
          reachScore: typeof h.reachIndex === 'number' ? h.reachIndex : null,
          engagementScore: typeof h.engagementIndex === 'number' ? h.engagementIndex : null,
          trend: ['up', 'down', 'stable'].includes(String(h.trend)) ? h.trend : 'unknown',
        }]);
      }
    } else if (healthRes.status === 'fulfilled' && !responseFailed(healthPayload) && health && typeof health === 'object' && !Array.isArray(health)) {
      const h = health;
      setEngineStatus(typeof h.status === 'string' ? h.status : 'UNKNOWN');
      setHealthConditions(Array.isArray(h.conditions) ? h.conditions : []);
      setBrands([{
        brandName: typeof h.brandName === 'string' && h.brandName.trim() ? h.brandName : 'Unnamed backend brand',
        overallScore: typeof h.overallScore === 'number' ? h.overallScore : null,
        sentimentScore: typeof h.sentimentIndex === 'number' ? h.sentimentIndex : null,
        reachScore: typeof h.reachIndex === 'number' ? h.reachIndex : null,
        engagementScore: typeof h.engagementIndex === 'number' ? h.engagementIndex : null,
        trend: ['up', 'down', 'stable'].includes(String(h.trend)) ? h.trend : 'unknown',
      }]);
    } else {
      errors.push('condition health');
    }

    if (baselineRes.status === 'fulfilled' && !responseFailed(baselineRes.value)) {
      const records = asArray(baselineRes.value, 'baselines');
      if (records === null) {
        errors.push('engagement baselines');
      } else setBaselines(records.filter((b: any) => b && typeof b.metric === 'string').map((b: any) => ({
        metric: b.metric,
        baselineValue: (b.baseline ?? b.mean) == null ? '—' : String(b.baseline ?? b.mean),
        currentValue: b.current == null ? '—' : String(b.current),
        variance: b.delta == null ? '—' : String(b.delta),
        status: ['above', 'below', 'nominal'].includes(String(b.status))
          ? b.status
          : typeof b.current === 'number' && typeof b.baseline === 'number'
            ? b.current > b.baseline ? 'above' : b.current < b.baseline ? 'below' : 'nominal'
            : 'unknown',
      })));
    } else {
      errors.push('engagement baselines');
    }

    if (experimentRes.status === 'fulfilled' && !responseFailed(experimentRes.value)) {
      const records = asArray(experimentRes.value, 'experiments');
      if (records === null) {
        errors.push('experiments');
      } else setExperiments(records.filter((e: any) => e && (e.id != null || e.experiment_id != null)).map((e: any) => ({
        id: String(e.id ?? e.experiment_id),
        experimentName: String(e.name ?? e.title ?? 'Unnamed experiment'),
        variantA: String(e.variantA ?? e.control ?? '—'),
        variantB: String(e.variantB ?? e.variant ?? '—'),
        sampleSize: typeof e.sampleSize === 'number' ? e.sampleSize
          : Array.isArray(e.control_results) && Array.isArray(e.variant_results)
            ? e.control_results.length + e.variant_results.length
            : null,
        conversionDelta: e.conversionDelta == null ? '—' : String(e.conversionDelta),
        status: ['running', 'completed', 'paused'].includes(String(e.status)) ? e.status : 'unknown',
      })));
    } else {
      errors.push('experiments');
    }

    if (decisionRes.status === 'fulfilled' && !responseFailed(decisionRes.value)) {
      const records = asArray(decisionRes.value, 'decisions');
      if (records === null) {
        errors.push('decision history');
      } else setDecisions(records.filter((d: any) => d && (d.id != null || d.decision_id != null)).map((d: any) => ({
        id: String(d.id ?? d.decision_id),
        timestamp: typeof d.timestamp === 'string' ? d.timestamp : typeof d.created_at === 'string' ? d.created_at : 'UNKNOWN',
        ruleTrigger: typeof d.condition === 'string' ? d.condition : typeof d.reason === 'string' ? d.reason : typeof d.state === 'string' ? d.state : 'UNKNOWN TRIGGER',
        decision: [d.action ?? d.recommended_action, d.result ?? d.status].filter((v) => typeof v === 'string' && v.length).join(' → ') || 'Decision detail unavailable',
        impactScore: typeof d.impactScore === 'number' ? d.impactScore : null,
      })));
    } else {
      errors.push('decision history');
    }

    if (epoch !== requestEpoch.current || sequence !== pollSequence.current || useStore.getState().workspaceId !== requestedWorkspace) return;
    const observedAt = new Date().toISOString();
    setLoadErrors(errors);
    if (errors.length === 0) setLastSuccessfulAt(observedAt);
    else setLastPartialAt(observedAt);
    setRefreshing(false);
  }, [workspaceId]);

  useEffect(() => {
    requestEpoch.current += 1;
    setBrands([]); setEngineStatus(null); setHealthConditions([]); setBaselines([]); setExperiments([]); setDecisions([]);
    pollSequence.current += 1;
    setLoadErrors([]); setLastSuccessfulAt(null); setLastPartialAt(null); setRefreshing(false);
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
        <ConditionHeader
          hasData={Boolean(engineStatus) || brands.length > 0 || baselines.length > 0 || experiments.length > 0 || decisions.length > 0}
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
        {(lastSuccessfulAt || lastPartialAt) && <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[10px] font-mono text-slate-500"><span>Last complete read: {lastSuccessfulAt ? new Date(lastSuccessfulAt).toLocaleString() : 'NOT YET CONFIRMED'}</span>{lastPartialAt && <span>Latest partial read: {new Date(lastPartialAt).toLocaleString()}</span>}</div>}
        {loadErrors.length > 0 && <div className="mt-3"><AwaitingTelemetry label="Partial condition evidence · retained values may be stale" detail={`Unavailable sources: ${loadErrors.join(', ')}. Last successful values are retained and must not be treated as freshly verified.`} /></div>}
        <BrandHealthScores brands={filteredBrands} engineStatus={engineStatus} conditions={healthConditions}/>
        <BentoGrid className="mt-5">
          <BentoItem span="wide"><ConditionEvaluatorPanel /></BentoItem>
          <BentoItem span="hero"><TrendAnalysisChart /></BentoItem>
          <BentoItem span="tall-3"><ActiveExperimentsTable experiments={filteredExperiments} /></BentoItem>
          <BentoItem span="tall-3"><EngagementBaselines baselines={filteredBaselines} /></BentoItem>
          <BentoItem span="wide"><DecisionHistoryLog decisions={filteredDecisions} /></BentoItem>
        </BentoGrid>
      </div>
    </PageContainer>
  );
}
