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
  const [beatCount, setBeatCount] = useState(0);
  const [lastBeatTime, setLastBeatTime] = useState('—');
  const [bpm, setBpm] = useState(0);
  const [services, setServices] = useState<ServiceHeartbeat[]>([]);
  const [graphData, setGraphData] = useState<BeatDataPoint[]>([]);

  const loadData = async () => {
    try {
      const hbRes = await api.getHeartbeatStatus();
      if (hbRes) {
        setBpm(typeof hbRes.bpm === 'number' ? hbRes.bpm : 0);
        setBeatCount(typeof hbRes.totalBeats === 'number' ? hbRes.totalBeats : typeof hbRes.beatCount === 'number' ? hbRes.beatCount : 0);
        setLastBeatTime(hbRes.pulseLatencyMs != null ? `${hbRes.pulseLatencyMs}ms ago` : '—');
      }

      const svcRes = await api.getHeartbeatServices();
      if (svcRes?.services) {
        setServices(
          svcRes.services.map((s: any) => ({
            serviceName: s.name,
            endpoint: `grpc://${s.id}.kanyoza.internal:9090`,
            latencyMs: s.latency == null ? null : parseFloat(s.latency),
            status: s.status === 'responding' ? 'responding' : 'slow',
            lastBeat: s.latency == null ? '—' : `${s.latency}ms ago`,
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
