import { useState, useEffect } from 'react';
import { PageContainer } from '../../components/layout/PageContainer';
import { HeartbeatHeader } from './HeartbeatHeader';
import { LiveHeartbeatPulse } from './LiveHeartbeatPulse';
import { ServicesRespondingTable } from './ServicesRespondingTable';
import { HeartbeatHistoryGraph } from './HeartbeatHistoryGraph';
import { ServiceHeartbeat, BeatDataPoint } from './types';
import { api } from '../../lib/apiClient';
import { EnterpriseFilterBar } from '../../components/ui/EnterpriseFilterBar';
import { LiveResourceList } from '../../components/ui/LiveResourceList';
/* __LIVE_RESOURCE_INJECTED__ */

export function HeartbeatPage() {
  const [beatCount, setBeatCount] = useState<number | null>(null);
  const [lastBeatTime, setLastBeatTime] = useState<string | null>(null);
  const [bpm, setBpm] = useState<number | null>(null);
  const [services, setServices] = useState<ServiceHeartbeat[]>([]);
  const [graphData, setGraphData] = useState<BeatDataPoint[]>([]);

  const loadData = async () => {
    try {
      const hbRes = await api.getHeartbeatStatus();
      if (hbRes) {
        setBpm(typeof hbRes.bpm === 'number' ? hbRes.bpm : null);
        setBeatCount(typeof hbRes.totalBeats === 'number' ? hbRes.totalBeats : typeof hbRes.beatCount === 'number' ? hbRes.beatCount : null);
        setLastBeatTime(hbRes.lastBeatAt ?? hbRes.last_beat_at ?? hbRes.lastBeatTime ?? null);
      }

      const svcRes = await api.getHeartbeatServices();
      if (svcRes?.services) {
        setServices(
          svcRes.services.map((s: any) => ({
            serviceName: s.name,
            endpoint: s.endpoint ?? s.address ?? s.url ?? '—',
            latencyMs: s.latency == null ? null : parseFloat(s.latency),
            status: s.status === 'responding' ? 'responding' : s.status === 'slow' ? 'slow' : 'unknown',
            lastBeat: s.lastBeat ?? s.last_beat ?? '—',
            version: s.version || '—',
          }))
        );
      }

      const histRes = await api.getHeartbeatHistory();
      if (histRes?.history) {
        setGraphData(
          histRes.history.map((h: any) => ({
            time: h.time,
            bpm: h.bpm,
            latencyMs: h.latency,
          }))
        );
      }
    } catch (err) {
      console.error('Error fetching heartbeat data:', err);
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
        queryKey={['vitals', 'live']}
        fetcher={() => api.getOrganismVitals()}
        listKeys={['items','data']}
        title="Backend records"
        columns={['Name / id', 'Status']}
        emptyHint="Connected endpoint returned no rows — not simulated"
      />

      <HeartbeatHeader beatCount={beatCount} lastBeatTime={lastBeatTime} />

      <EnterpriseFilterBar searchPlaceholder="Filter microservice heartbeats, gRPC channels, or latency histograms..." />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <LiveHeartbeatPulse beatCount={beatCount} lastBeatTime={lastBeatTime} bpm={bpm} />

        <div className="lg:col-span-2 space-y-5">
          <ServicesRespondingTable services={services} />
          <HeartbeatHistoryGraph data={graphData} />
        </div>
      </div>
    </PageContainer>
  );
}
