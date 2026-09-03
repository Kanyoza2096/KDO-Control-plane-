import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { useStore } from '../../store/useStore';
import { AlertTriangle, ShieldCheck, Plus } from 'lucide-react';

export function IncidentCenterHeader() {
  const { showToast, addActivity, incidents } = useStore();
  const unresolved = incidents.filter(i => i.status !== 'resolved').length;

  const handleSimulateIncident = () => {
    addActivity({
      source: 'guardian',
      type: 'SYNTHETIC_INCIDENT_DRILL',
      message: 'Synthetic drill INC-9002 generated: Automated triage bots dispatched response within 1.2s',
      status: 'warning'
    });
    showToast('Synthetic Incident Drill Generated & Mitigated.');
  };

  return (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-800/80">
      <div>
        <div className="flex items-center gap-2.5">
          <h1 className="text-xl md:text-2xl font-bold tracking-tight text-white font-mono flex items-center gap-2">
            <AlertTriangle className="w-6 h-6 text-orange-400" />
            INCIDENT TRIAGE &amp; MITIGATION
          </h1>
          <Badge variant={unresolved > 0 ? 'error' : 'success'} liveDot>
            {unresolved > 0 ? `${unresolved} ACTIVE INCIDENTS` : 'ALL INCIDENTS RESOLVED'}
          </Badge>
        </div>
        <p className="text-xs text-slate-400 font-mono mt-0.5">
          Mean Time To Detect (MTTD: 1.4s) &bull; Mean Time To Remediate (MTTR: 48s) &bull; Zero Data Loss SLA
        </p>
      </div>

      <div className="flex items-center gap-2.5">
        <Button
          variant="outline"
          size="sm"
          onClick={() => showToast('Exported Root Cause Analysis post-mortem reports to S3 cold storage.')}
          leftIcon={<ShieldCheck className="w-3.5 h-3.5" />}
          className="text-xs font-mono"
        >
          Export Post-Mortems
        </Button>
        <Button
          variant="cyber"
          size="sm"
          onClick={handleSimulateIncident}
          leftIcon={<Plus className="w-3.5 h-3.5" />}
          className="text-xs font-mono"
        >
          Trigger Drill
        </Button>
      </div>
    </div>
  );
}
