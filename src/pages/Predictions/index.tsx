import { useMemo } from 'react';
import { PageContainer } from '../../components/layout/PageContainer';
import { Badge } from '../../components/ui/Badge';
import { AwaitingTelemetry } from '../../components/ui/AwaitingTelemetry';
import { SourceReadout } from '../../components/system/SourceReadout';
import { useBackendQuery } from '../../hooks/useBackendQuery';
import { api } from '../../lib/apiClient';
import { useStore } from '../../store/useStore';
import { BestPostingTimesMatrix } from './BestPostingTimesMatrix';
import { EngagementPredictionsChart } from './EngagementPredictionsChart';
import { ConfidenceRadarCard } from './ConfidenceRadarCard';
import { EnterpriseFilterBar } from '../../components/ui/EnterpriseFilterBar';
import { Beaker, AlertTriangle } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { deriveSourceState, readCollection } from '../../lib/sourceState';

function numberOrNull(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

/**
 * Experiments / Predictions — backend forecasts only.
 * Each endpoint is an independent source. A missing endpoint is UNAVAILABLE,
 * never an empty chart, and optimal-time evidence is never substituted with a
 * different forecast endpoint.
 */
export function PredictionsPage() {
  const workspaceId = useStore((state) => state.workspaceId);

  const forecastQ = useBackendQuery(['engagement-forecast'], () => api.getEngagementForecast(), {
    enabled: Boolean(workspaceId),
    refetchInterval: 20_000,
  });
  const confidenceQ = useBackendQuery(['prediction-confidence'], () => api.getPredictionConfidence(), {
    enabled: Boolean(workspaceId),
    refetchInterval: 20_000,
  });
  const timesQ = useBackendQuery(['optimal-times'], () => api.getOptimalPostingTimes(), {
    enabled: Boolean(workspaceId),
    refetchInterval: 30_000,
  });

  const forecastRows = useMemo(
    () => readCollection(forecastQ.data, ['items', 'data', 'forecast', 'predictions', 'channels']),
    [forecastQ.data]
  );
  const timesRows = useMemo(
    () => readCollection(timesQ.data, ['items', 'data', 'slots', 'cells', 'times']),
    [timesQ.data]
  );
  const confidenceRows = useMemo(() => {
    const payload = confidenceQ.data as any;
    if (payload?.confidence && typeof payload.confidence === 'object' && !Array.isArray(payload.confidence)) {
      return Object.entries(payload.confidence).map(([channel, score]) => ({
        channel,
        timeframe: '—',
        predictedReach: null as number | null,
        confidence: numberOrNull(score),
      }));
    }
    const rows = readCollection(confidenceQ.data, ['confidence', 'channels', 'items', 'data']);
    if (!rows) return null;
    return rows.map((row: any) => ({
      channel: String(row.channel ?? row.name ?? row.platform ?? '—'),
      timeframe: String(row.timeframe ?? row.window ?? '—'),
      predictedReach: numberOrNull(row.predictedReach ?? row.reach ?? row.predicted_reach),
      confidence: numberOrNull(row.confidence ?? row.score),
    }));
  }, [confidenceQ.data]);

  const predictions = useMemo(() => {
    if (forecastRows && forecastRows.length) {
      return forecastRows.map((row: any) => ({
        channel: String(row.channel ?? row.name ?? row.platform ?? '—'),
        timeframe: String(row.timeframe ?? row.window ?? '—'),
        predictedReach: numberOrNull(row.predictedReach ?? row.reach ?? row.predicted_reach),
        confidence: numberOrNull(row.confidence ?? row.score),
      }));
    }
    return confidenceRows ?? [];
  }, [forecastRows, confidenceRows]);

  const forecastState = deriveSourceState({
    enabled: Boolean(workspaceId),
    isLoading: forecastQ.isLoading,
    isError: forecastQ.isError,
    hasData: forecastQ.data != null,
    count: forecastRows?.length ?? null,
    shapeValid: forecastQ.data == null ? undefined : forecastRows !== null,
  });
  const confidenceState = deriveSourceState({
    enabled: Boolean(workspaceId),
    isLoading: confidenceQ.isLoading,
    isError: confidenceQ.isError,
    hasData: confidenceQ.data != null,
    count: confidenceRows?.length ?? null,
    shapeValid: confidenceQ.data == null ? undefined : confidenceRows !== null,
  });
  const timesState = deriveSourceState({
    enabled: Boolean(workspaceId),
    isLoading: timesQ.isLoading,
    isError: timesQ.isError,
    hasData: timesQ.data != null,
    count: timesRows?.length ?? null,
    shapeValid: timesQ.data == null ? undefined : timesRows !== null,
  });

  const confidencePayload = confidenceQ.data as any;
  const accuracyValue = confidenceState === 'OBSERVED'
    ? numberOrNull(confidencePayload?.overallScore ?? confidencePayload?.accuracy ?? confidencePayload?.overall)
    : null;
  const sourceIssue = [forecastState, confidenceState, timesState].some(
    (state) => state === 'ERROR' || state === 'UNAVAILABLE' || state === 'STALE'
  );

  return (
    <PageContainer>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800/80">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2 font-mono">
              <Beaker className="w-5 h-5 text-cyan-400" />
              EXPERIMENTS / PREDICTIONS
            </h1>
            <Badge variant={workspaceId ? 'cyan' : 'warning'}>
              {workspaceId ? 'WORKSPACE BOUND' : 'WORKSPACE REQUIRED'}
            </Badge>
            {accuracyValue != null && (
              <Badge variant="cyan" size="sm">
                Reported accuracy {accuracyValue}%
              </Badge>
            )}
          </div>
          <p className="text-xs text-slate-400 font-mono mt-0.5">
            Controlled forecasts from independent backend sources — missing values stay unavailable
          </p>
        </div>
      </div>

      <div className="grid gap-2 lg:grid-cols-3">
        <SourceReadout label="Engagement forecast" path="GET /predictions/forecast" state={forecastState} observedAt={forecastQ.dataUpdatedAt || null} detail={forecastState === 'ERROR' ? forecastQ.error?.message : forecastState === 'STALE' ? 'Refresh failed; the last successful forecast is retained and may be stale.' : forecastState === 'EMPTY' ? 'Backend returned an empty forecast collection.' : undefined} />
        <SourceReadout label="Prediction confidence" path="GET /predictions/confidence" state={confidenceState} observedAt={confidenceQ.dataUpdatedAt || null} detail={confidenceState === 'ERROR' ? confidenceQ.error?.message : confidenceState === 'STALE' ? 'Refresh failed; the last successful confidence snapshot is retained and may be stale.' : confidenceState === 'EMPTY' ? 'Backend returned no confidence rows.' : undefined} />
        <SourceReadout label="Optimal posting times" path="GET /predictions/optimal-times" state={timesState} observedAt={timesQ.dataUpdatedAt || null} detail={timesState === 'ERROR' ? timesQ.error?.message : timesState === 'STALE' ? 'Refresh failed; the last successful optimal-time snapshot is retained and may be stale.' : timesState === 'EMPTY' ? 'Backend returned no optimal-time cells.' : undefined} />
      </div>

      {sourceIssue && (
        <Card variant="glass" className="flex items-start gap-3 border border-amber-500/20 p-4">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
          <div>
            <p className="font-semibold text-amber-200">One or more prediction sources need attention</p>
            <p className="mt-1 text-sm text-slate-400">Each source fails independently. A missing endpoint is never rendered as an empty forecast, and optimal-time evidence is not substituted with another endpoint.</p>
          </div>
        </Card>
      )}

      <EnterpriseFilterBar searchPlaceholder="Filter models, slots, channels…" />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mt-4">
        <div className="lg:col-span-2 space-y-5">
          {timesState === 'LOADING' ? (
            <Card variant="glass" className="p-6"><AwaitingTelemetry label="Loading optimal-time matrix" /></Card>
          ) : timesState === 'ERROR' || timesState === 'UNAVAILABLE' ? (
            <Card variant="glass" className="p-6"><AwaitingTelemetry error={timesState === 'ERROR' ? timesQ.error?.message : 'Optimal-time source unavailable for this workspace.'} /></Card>
          ) : timesRows && timesRows.length > 0 ? (
            <BestPostingTimesMatrix cells={timesRows as any} />
          ) : (
            <Card variant="glass" className="p-6"><AwaitingTelemetry label="No optimal-time matrix" detail="Backend returned an empty optimal-time collection — not simulated" /></Card>
          )}

          {forecastState === 'ERROR' || forecastState === 'UNAVAILABLE' ? (
            <Card variant="glass" className="p-6"><AwaitingTelemetry error={forecastState === 'ERROR' ? forecastQ.error?.message : 'Engagement forecast unavailable for this workspace.'} /></Card>
          ) : (
            <EngagementPredictionsChart />
          )}
        </div>

        <div>
          {confidenceState === 'LOADING' ? (
            <Card variant="glass" className="p-6"><AwaitingTelemetry label="Loading channel confidence" /></Card>
          ) : confidenceState === 'ERROR' || confidenceState === 'UNAVAILABLE' ? (
            <Card variant="glass" className="p-6"><AwaitingTelemetry error={confidenceState === 'ERROR' ? confidenceQ.error?.message : 'Prediction confidence unavailable for this workspace.'} /></Card>
          ) : predictions.length > 0 ? (
            <ConfidenceRadarCard predictions={predictions} />
          ) : (
            <Card variant="glass" className="p-6"><AwaitingTelemetry label="No channel confidence rows" detail="Backend returned no forecast or confidence rows — not simulated" /></Card>
          )}
        </div>
      </div>
    </PageContainer>
  );
}

export default PredictionsPage;
