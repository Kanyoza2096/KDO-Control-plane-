import { Badge } from '../../components/ui/Badge';
import { useStore } from '../../store/useStore';
import { AlertTriangle } from 'lucide-react';

export function IncidentCenterHeader() {
  const incidents = useStore((s) => s.incidents);
  const incidentsLoaded = useStore((s) => s.incidentsLoaded);
  const unresolved = incidents.filter(i => i.status !== 'resolved').length;



  return (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-800/80">
      <div>
        <div className="flex items-center gap-2.5">
          <h1 className="text-xl md:text-2xl font-bold tracking-tight text-white font-mono flex items-center gap-2">
            <AlertTriangle className="w-6 h-6 text-orange-400" />
            INCIDENT TRIAGE &amp; MITIGATION
          </h1>
          <Badge variant={!incidentsLoaded ? 'secondary' : unresolved > 0 ? 'error' : 'success'} liveDot={!incidentsLoaded ? false : true}>
            {!incidentsLoaded ? 'INCIDENT STATE UNKNOWN' : unresolved > 0 ? `${unresolved} ACTIVE INCIDENTS` : 'ALL INCIDENTS RESOLVED'}
          </Badge>
        </div>
        <p className="text-xs text-slate-400 font-mono mt-0.5">
          Incident state and outcomes are sourced from the backend
        </p>
      </div>

      <div className="text-[11px] font-mono text-slate-500">
        Backend incident telemetry only
      </div>
    </div>
  );
}
