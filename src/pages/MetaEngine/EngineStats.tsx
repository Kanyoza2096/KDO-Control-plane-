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
  const { data: diagnoses, isLoading: diagnosesLoading, isError: diagnosesError } = useBackendQuery(['meta', 'diagnoses'], () => api.getMetaDiagnoses());

  const enginePayload: any = (engines as any)?.data ?? engines;
  const incidentPayload: any = (incidents as any)?.data ?? incidents;
  const diagnosisPayload: any = (diagnoses as any)?.data ?? diagnoses;
  const engineList: any[] = Array.isArray(enginePayload) ? enginePayload : Array.isArray(enginePayload?.engines) ? enginePayload.engines : Array.isArray(enginePayload?.items) ? enginePayload.items : [];
  const incidentList: any[] | null = Array.isArray(incidentPayload) ? incidentPayload : Array.isArray(incidentPayload?.incidents) ? incidentPayload.incidents : Array.isArray(incidentPayload?.items) ? incidentPayload.items : null;
  const diagnosisList: any[] | null = Array.isArray(diagnosisPayload) ? diagnosisPayload : Array.isArray(diagnosisPayload?.diagnoses) ? diagnosisPayload.diagnoses : Array.isArray(diagnosisPayload?.items) ? diagnosisPayload.items : null;

  const openIncidents = incidentList?.filter(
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
            : payload.status ?? payload.state ?? '—'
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
            : (Array.isArray(enginePayload) || Array.isArray(enginePayload?.engines) || Array.isArray(enginePayload?.items)) ? displayMetric(engineList.length) : '—'
        }
        delta="GET /meta/engines"
        deltaType="neutral"
        icon={<Cpu className="w-5 h-5" />}
      />

      <StatCard
        label="Open meta incidents"
        value={openIncidents == null ? '—' : displayMetric(openIncidents)}
        delta={openIncidents == null ? 'incident feed unavailable' : openIncidents > 0 ? 'needs review' : 'no open incidents reported'}
        deltaType={openIncidents == null ? 'neutral' : openIncidents > 0 ? 'negative' : 'positive'}
        icon={<AlertTriangle className="w-5 h-5" />}
        glow={openIncidents != null && openIncidents > 0 ? 'rose' : 'none'}
      />

      <StatCard
        label="Diagnoses available"
        value={diagnosesLoading ? '—' : diagnosesError ? 'unavailable' : diagnosisList == null ? 'unknown' : displayMetric(diagnosisList.length)}
        delta={diagnosesError ? 'diagnosis endpoint unreachable' : 'GET /meta/diagnoses'}
        deltaType="neutral"
        icon={<Activity className="w-5 h-5" />}
      />
    </>
  );
}
