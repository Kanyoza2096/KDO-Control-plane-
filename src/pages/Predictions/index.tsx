import { useMemo } from 'react';
import { PageContainer } from '../../components/layout/PageContainer';
import { Badge } from '../../components/ui/Badge';
import { AwaitingTelemetry, asList } from '../../components/ui/AwaitingTelemetry';
import { useBackendQuery } from '../../hooks/useBackendQuery';
import { api } from '../../lib/apiClient';
import { useStore } from '../../store/useStore';
import {
  deriveTelemetryLink,
  formatAge,
  observeNumber,
  telemetryLabel,
  displayMetric,
} from '../../lib/observability';
import { BestPostingTimesMatrix } from './BestPostingTimesMatrix';
import { EngagementPredictionsChart } from './EngagementPredictionsChart';
import { ConfidenceRadarCard } from './ConfidenceRadarCard';
import { EnterpriseFilterBar } from '../../components/ui/EnterpriseFilterBar';
import { Beaker } from 'lucide-react';
import { Card } from '../../components/ui/Card';

/**
 * Experiments / Predictions — backend forecasts only.
 * Never invents channel reach numbers when confidence payload is partial.
 */
export function PredictionsPage() {
  const isLive = useStore((s) => s.isUsingLiveBackendData);
  const lastSyncAt = useStore((s) => s.lastSyncAt);
  const wsConnected = useStore((s) => s.wsConnected);

  const link = deriveTelemetryLink({
    isConnected: Boolean(wsConnected ?? isLive),
    isUsingLiveBackendData: isLive,
    lastSyncAt,
  });

  const forecastQ = useBackendQuery(['engagement-forecast'], () => api.getEngagementForecast(), {
    refetchInterval: 20_000,
  });
  const confidenceQ = useBackendQuery(['prediction-confidence'], () => api.getPredictionConfidence(), {
    refetchInterval: 20_000,
  });
  const timesQ = useBackendQuery(['optimal-times'], () => api.getOptimalPostingTimes?.() ?? api.getEngagementForecast(), {
    refetchInterval: 30_000,
  });

  const predictions = useMemo(() => {
    const list = asList(forecastQ.data, ['items', 'data', 'forecast', 'predictions', 'channels']);
    if (list.length) {
      return list.map((row: any) => ({
        channel: String(row.channel ?? row.name ?? row.platform ?? '—'),
        timeframe: String(row.timeframe ?? row.window ?? '—'),
        predictedReach:
          typeof row.predictedReach === 'number'
            ? row.predictedReach
            : typeof row.reach === 'number'
              ? row.reach
              : typeof row.predicted_reach === 'number'
                ? row.predicted_reach
                : null,
        confidence:
          typeof row.confidence === 'number'
            ? row.confidence
            : typeof row.score === 'number'
              ? row.score
              : null,
      }));
    }
    // confidence-only payload: show channels with confidence, reach = null (—)
    const conf = confidenceQ.data as any;
    if (conf?.confidence && typeof conf.confidence === 'object') {
      return Object.entries(conf.confidence).map(([channel, score]) => ({
        channel,
        timeframe: '—',
        predictedReach: null as number | null,
        confidence: typeof score === 'number' ? score : null,
      }));
    }
    return [];
  }, [forecastQ.data, confidenceQ.data]);

  const cells = useMemo(() => {
    const list = asList(timesQ.data, ['items', 'data', 'slots', 'cells', 'times']);
    return list;
  }, [timesQ.data]);

  const accuracyObs = observeNumber(
    (confidenceQ.data as any)?.overallScore ??
      (confidenceQ.data as any)?.accuracy ??
      (confidenceQ.data as any)?.overall,
    confidenceQ.data ? 'backend' : 'none'
  );

  const loading = forecastQ.isLoading && confidenceQ.isLoading;
  const errored = forecastQ.isError && confidenceQ.isError;

  return (
    <PageContainer>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800/80">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2 font-mono">
              <Beaker className="w-5 h-5 text-emerald-400" />
              EXPERIMENTS / PREDICTIONS
            </h1>
            <Badge
              variant={
                link === 'live' ? 'success' : link === 'stale' || link === 'degraded' ? 'warning' : 'default'
              }
              liveDot={link === 'live'}
            >
              {link === 'live' ? `LIVE · ${formatAge(lastSyncAt)}` : telemetryLabel(link)}
            </Badge>
            {accuracyObs.value != null && (
              <Badge variant="cyan" size="sm">
                Accuracy {displayMetric(accuracyObs, { digits: 1 })}%
              </Badge>
            )}
          </div>
          <p className="text-xs text-slate-400 font-mono mt-0.5">
            Controlled forecasts from backend — missing reach stays —
          </p>
        </div>
      </div>

      <EnterpriseFilterBar searchPlaceholder="Filter models, slots, channels…" />

      {loading && (
        <div className="mt-4">
          <AwaitingTelemetry label="Loading predictions" />
        </div>
      )}
      {errored && (
        <div className="mt-4">
          <AwaitingTelemetry
            error={
              forecastQ.error?.message ||
              confidenceQ.error?.message ||
              'Prediction endpoints unreachable'
            }
          />
        </div>
      )}

      {!loading && !errored && predictions.length === 0 && cells.length === 0 && (
        <div className="mt-4">
          <AwaitingTelemetry
            label="No prediction data"
            detail="Backend returned empty forecast/confidence — not simulated"
          />
        </div>
      )}

      {(predictions.length > 0 || cells.length > 0) && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mt-4">
          <div className="lg:col-span-2 space-y-5">
            {cells.length > 0 ? (
              <BestPostingTimesMatrix cells={cells as any} />
            ) : (
              <Card variant="glass" className="p-6">
                <AwaitingTelemetry
                  label="No optimal-time matrix"
                  detail="Endpoint empty"
                  className="border-0 bg-transparent py-6"
                />
              </Card>
            )}
            <EngagementPredictionsChart />
          </div>
          <div>
            {predictions.length > 0 ? (
              <ConfidenceRadarCard predictions={predictions as any} />
            ) : (
              <AwaitingTelemetry label="No channel confidence rows" />
            )}
          </div>
        </div>
      )}
    </PageContainer>
  );
}

export default PredictionsPage;
