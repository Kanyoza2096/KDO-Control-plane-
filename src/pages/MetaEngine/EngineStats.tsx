import { StatCard } from '../../components/ui/StatCard';
import { Cpu, Activity, AlertTriangle, HeartPulse } from 'lucide-react';
import { api } from '../../lib/apiClient';
import { useBackendQuery, metricNum } from '../../hooks/useBackendQuery';
import { displayMetric } from '../../utils/formatters';

/**
 * Pure projector — Meta engine status from GET /meta/status, engines, incidents.
 */
export function EngineStats() {
  const { data: status, isLoading, isError } = useBackendQuery(['meta', 'status'], () =>
    api.getMetaStatus()
  );
  const { data: engines } = useBackendQuery(['meta', 'engines'], () => api.getMetaEngines());
  const { data: incidents } = useBackendQuery(['meta', 'incidents'], () => api.getMetaIncidents());

  const engineList: any[] = Array.isArray(engines)
    ? engines
    : engines?.engines || engines?.data || [];
  const incidentList: any[] = Array.isArray(incidents)
    ? incidents
    : incidents?.incidents || incidents?.data || [];

  const openIncidents = incidentList.filter(
    (i) => !['resolved', 'closed'].includes(String(i.status || '').toLowerCase())
  ).length;

  const payload = status?.data ?? status ?? {};
  const healthy = metricNum(payload.healthy_engines, payload.healthy);
  const total = metricNum(payload.total_engines, engineList.length);

  return (
    <>
      <StatCard
        label="Meta status"
        value={
          isLoading
            ? '—'
            : payload.status || payload.state || (isError ? '—' : 'ok')
        }
        delta={isError ? 'backend unreachable' : 'GET /meta/status'}
        deltaType="neutral"
        icon={<HeartPulse className="w-5 h-5" />}
        live={!isError && !isLoading}
      />

      <StatCard
        label="Engines"
        value={
          total != null
            ? healthy != null
              ? `${healthy} / ${total}`
              : displayMetric(total)
            : displayMetric(engineList.length)
        }
        delta="GET /meta/engines"
        deltaType="neutral"
        icon={<Cpu className="w-5 h-5" />}
      />

      <StatCard
        label="Open meta incidents"
        value={displayMetric(openIncidents)}
        delta={openIncidents > 0 ? 'needs heal' : 'clear'}
        deltaType={openIncidents > 0 ? 'negative' : 'positive'}
        icon={<AlertTriangle className="w-5 h-5" />}
        glow={openIncidents > 0 ? 'rose' : 'none'}
      />

      <StatCard
        label="Diagnoses available"
        value={isLoading ? '—' : 'ready'}
        delta="POST /meta/diagnose when needed"
        deltaType="neutral"
        icon={<Activity className="w-5 h-5" />}
      />
    </>
  );
}
