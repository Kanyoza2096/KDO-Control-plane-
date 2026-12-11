import { useCallback, useEffect, useRef, useState } from 'react';
import { PageContainer } from '../../components/layout/PageContainer';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { HeartbeatHeader } from './HeartbeatHeader';
import { LiveHeartbeatPulse } from './LiveHeartbeatPulse';
import { ServicesRespondingTable } from './ServicesRespondingTable';
import { HeartbeatHistoryGraph } from './HeartbeatHistoryGraph';
import { ServiceHeartbeat, BeatDataPoint } from './types';
import { api } from '../../lib/apiClient';
import { EnterpriseFilterBar } from '../../components/ui/EnterpriseFilterBar';
import { LiveResourceList } from '../../components/ui/LiveResourceList';
/* __LIVE_RESOURCE_INJECTED__ */

type SourceKey = 'heartbeat' | 'services' | 'history';
type SourceObservation = {
  state: 'not-observed' | 'observed' | 'stale' | 'unavailable' | 'not-exposed';
  observedAt: string | null;
  checkedAt: string | null;
  detail?: string;
};
type SourceObservations = Record<SourceKey, SourceObservation>;

const initialSources: SourceObservations = {
  heartbeat: { state: 'not-observed', observedAt: null, checkedAt: null },
  services: { state: 'not-observed', observedAt: null, checkedAt: null },
  history: { state: 'not-observed', observedAt: null, checkedAt: null },
};

function isRecord(value: unknown): value is Record<string, any> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function sourceFailure(previous: SourceObservation, checkedAt: string, detail: string): SourceObservation {
  return {
    state: previous.observedAt ? 'stale' : 'unavailable',
    observedAt: previous.observedAt,
    checkedAt,
    detail,
  };
}

export function HeartbeatPage() {
  const [beatCount, setBeatCount] = useState<number | null>(null);
  const [lastBeatTime, setLastBeatTime] = useState<string | null>(null);
  const [bpm, setBpm] = useState<number | null>(null);
  const [services, setServices] = useState<ServiceHeartbeat[]>([]);
  const [graphData, setGraphData] = useState<BeatDataPoint[]>([]);
  const [sources, setSources] = useState<SourceObservations>(initialSources);
  const refreshInFlight = useRef(false);

  const loadData = useCallback(async () => {
    if (refreshInFlight.current) return;
    refreshInFlight.current = true;
    const checkedAt = new Date().toISOString();

    try {
      const results = await Promise.allSettled([
        api.getHeartbeatStatus(),
        api.getHeartbeatServices(),
        api.getHeartbeatHistory(),
      ]);

      setSources((previous) => {
        const next = { ...previous };
        const names: SourceKey[] = ['heartbeat', 'services', 'history'];
        results.forEach((result, index) => {
          const key = names[index];
          if (result.status === 'rejected') {
            const reason = result.reason;
            next[key] = sourceFailure(
              previous[key],
              checkedAt,
              reason instanceof Error ? reason.message : 'Backend request failed',
            );
          }
        });
        return next;
      });

      const [heartbeatResult, servicesResult, historyResult] = results;

      if (heartbeatResult.status === 'fulfilled') {
        const payload = heartbeatResult.value?.data ?? heartbeatResult.value;
        if (isRecord(payload)) {
          setBpm(typeof payload.bpm === 'number' && Number.isFinite(payload.bpm) ? payload.bpm : null);
          setBeatCount(
            typeof payload.totalBeats === 'number' && Number.isFinite(payload.totalBeats)
              ? payload.totalBeats
              : typeof payload.beatCount === 'number' && Number.isFinite(payload.beatCount)
                ? payload.beatCount
                : null,
          );
          setLastBeatTime(payload.lastBeatAt ?? payload.last_beat_at ?? payload.lastBeatTime ?? null);
          setSources((previous) => ({
            ...previous,
            heartbeat: { state: 'observed', observedAt: checkedAt, checkedAt },
          }));
        } else {
          setSources((previous) => ({
            ...previous,
            heartbeat: { ...sourceFailure(previous.heartbeat, checkedAt, 'Response did not contain a heartbeat status object'), state: previous.heartbeat.observedAt ? 'stale' : 'not-exposed' },
          }));
        }
      }

      if (servicesResult.status === 'fulfilled') {
        const payload = servicesResult.value?.data ?? servicesResult.value;
        if (isRecord(payload) && Array.isArray(payload.services)) {
          setServices(payload.services.filter(isRecord).map((service: any) => {
            const latency = service.latency == null ? null : Number(service.latency);
            const normalizedStatus = String(service.status ?? '').toLowerCase();
            return {
              serviceName: String(service.name ?? service.service_name ?? 'Unnamed service'),
              endpoint: service.endpoint ?? service.address ?? service.url ?? '—',
              latencyMs: latency !== null && Number.isFinite(latency) ? latency : null,
              status: normalizedStatus === 'responding'
                ? 'responding'
                : normalizedStatus === 'slow'
                  ? 'slow'
                  : normalizedStatus === 'unresponsive' || normalizedStatus === 'offline' || normalizedStatus === 'down'
                    ? 'unresponsive'
                    : 'unknown',
              lastBeat: service.lastBeat ?? service.last_beat ?? '—',
              version: service.version || '—',
            };
          }));
          setSources((previous) => ({
            ...previous,
            services: { state: 'observed', observedAt: checkedAt, checkedAt },
          }));
        } else {
          setSources((previous) => ({
            ...previous,
            services: { ...sourceFailure(previous.services, checkedAt, 'Response did not expose a services array'), state: previous.services.observedAt ? 'stale' : 'not-exposed' },
          }));
        }
      }

      if (historyResult.status === 'fulfilled') {
        const payload = historyResult.value?.data ?? historyResult.value;
        if (isRecord(payload) && Array.isArray(payload.history)) {
          setGraphData(payload.history.map((point: any) => ({
            time: String(point.time ?? '—'),
            bpm: typeof point.bpm === 'number' && Number.isFinite(point.bpm) ? point.bpm : null,
            latencyMs: point.latency == null || !Number.isFinite(Number(point.latency)) ? null : Number(point.latency),
          })));
          setSources((previous) => ({
            ...previous,
            history: { state: 'observed', observedAt: checkedAt, checkedAt },
          }));
        } else {
          setSources((previous) => ({
            ...previous,
            history: { ...sourceFailure(previous.history, checkedAt, 'Response did not expose a history array'), state: previous.history.observedAt ? 'stale' : 'not-exposed' },
          }));
        }
      }
    } finally {
      refreshInFlight.current = false;
    }
  }, []);

  useEffect(() => {
    void loadData();
    const interval = setInterval(() => void loadData(), 5000);
    return () => clearInterval(interval);
  }, [loadData]);

  const sourceLabels: Array<{ key: SourceKey; label: string }> = [
    { key: 'heartbeat', label: 'Heartbeat status' },
    { key: 'services', label: 'Service inventory' },
    { key: 'history', label: 'Heartbeat history' },
  ];

  return (
    <PageContainer>
      <div className="kdo-heartbeat-page space-y-4">
        <LiveResourceList
          queryKey={['vitals', 'live']}
          fetcher={() => api.getOrganismVitals()}
          listKeys={['items','data']}
          title="Backend records"
          columns={['Name / id', 'Status']}
          emptyHint="Connected endpoint returned no rows — not simulated"
        />
        <HeartbeatHeader beatCount={beatCount} lastBeatTime={lastBeatTime} freshnessState={sources.heartbeat.state} />
        <Card variant="glass" className="p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-[10px] font-mono uppercase tracking-[.18em] text-cyan-300">SOURCE FRESHNESS</div>
              <p className="mt-1 text-xs text-slate-500">Each backend feed refreshes independently. Failed refreshes retain the last successful snapshot and label it stale.</p>
            </div>
            <Badge variant="outline" size="sm">5-SECOND POLL · OVERLAP GUARD</Badge>
          </div>
          <div className="grid gap-2 md:grid-cols-3">
            {sourceLabels.map(({ key, label }) => {
              const source = sources[key];
              const statusLabel = source.state === 'observed'
                ? 'OBSERVED'
                : source.state === 'stale'
                  ? 'STALE SNAPSHOT'
                  : source.state === 'unavailable'
                    ? 'UNAVAILABLE'
                    : source.state === 'not-exposed'
                      ? 'NOT EXPOSED'
                      : 'NOT OBSERVED';
              return (
                <div key={key} className="rounded-lg border border-white/[.06] bg-white/[.02] p-3 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400">{label}</span>
                    <Badge variant={source.state === 'observed' ? 'success' : source.state === 'stale' ? 'warning' : 'secondary'} size="sm">{statusLabel}</Badge>
                  </div>
                  <div className="mt-2 text-[10px] text-slate-500">Last successful observation</div>
                  <div className="mt-0.5 text-xs font-mono text-slate-300 break-words">{source.observedAt ? new Date(source.observedAt).toLocaleString() : 'NONE'}</div>
                  {source.checkedAt && <div className="mt-1 text-[10px] text-slate-500">Last checked: {new Date(source.checkedAt).toLocaleTimeString()}</div>}
                  {source.detail && <div className="mt-1 text-[10px] text-amber-300 break-words">{source.detail}</div>}
                </div>
              );
            })}
          </div>
        </Card>
        <EnterpriseFilterBar searchPlaceholder="Filter microservice heartbeats, gRPC channels, or latency histograms..." />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <LiveHeartbeatPulse beatCount={beatCount} lastBeatTime={lastBeatTime} bpm={bpm} freshnessState={sources.heartbeat.state} />
          <div className="lg:col-span-2 space-y-5">
            <ServicesRespondingTable services={services} />
            <HeartbeatHistoryGraph data={graphData} />
          </div>
        </div>
      </div>
    </PageContainer>
  );
}
