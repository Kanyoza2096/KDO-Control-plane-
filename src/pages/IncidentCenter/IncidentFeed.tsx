import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { useStore } from '../../store/useStore';
import { AlertTriangle, ShieldCheck, CheckCircle2 } from 'lucide-react';

export function IncidentFeed() {
  const { incidents, neutralizeIncident } = useStore();

  return (
    <Card className="h-full justify-between" glow="rose">
      <div>
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-orange-400" />
            <h2 className="text-sm font-bold font-mono text-white tracking-wide uppercase">
              Real-Time Incident Triage Feed
            </h2>
          </div>
          <Badge variant="error" size="sm" liveDot>
            PRIORITY QUEUE
          </Badge>
        </div>

        <div className="space-y-3 overflow-y-auto max-h-[300px] pr-1">
          {incidents.map((incident) => {
            const isResolved = incident.status === 'resolved';
            return (
              <div
                key={incident.id}
                className={`p-3 rounded-xl border text-xs font-mono transition-all ${
                  isResolved
                    ? 'bg-slate-900/40 border-slate-800 opacity-60'
                    : incident.severity === 'critical'
                    ? 'bg-rose-950/20 border-rose-500/40'
                    : 'bg-slate-900/80 border-slate-800'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-100">{incident.id}</span>
                    <span className="text-slate-500">&bull;</span>
                    <span className="text-slate-300 font-semibold">{incident.title}</span>
                  </div>
                  <Badge
                    variant={
                      incident.severity === 'critical'
                        ? 'error'
                        : incident.severity === 'high'
                        ? 'warning'
                        : 'cyan'
                    }
                    size="sm"
                  >
                    {incident.severity.toUpperCase()}
                  </Badge>
                </div>

                <div className="text-[11px] text-slate-400 space-y-1 mb-2 bg-[#080c16] p-2 rounded-lg border border-slate-800/80">
                  <div className="flex justify-between">
                    <span>VECTOR: <strong className="text-sky-300">{incident.vector}</strong></span>
                    <span>DETECTED: <strong className="text-slate-300">{incident.detectedAt}</strong></span>
                  </div>
                  <div className="text-slate-300">
                    AI SUGGESTION: {incident.aiSuggestedAction}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1 text-[10px]">
                  <span className="text-slate-500">AFFECTED NODES: {incident.affectedNodes}</span>
                  {!isResolved ? (
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => neutralizeIncident(incident.id)}
                      className="text-[11px] py-1 px-3"
                      leftIcon={<ShieldCheck className="w-3 h-3" />}
                    >
                      Mitigate &amp; Resolve
                    </Button>
                  ) : (
                    <span className="text-emerald-400 font-bold flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> RESOLVED (MTTR: {incident.mttr})
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="pt-2 border-t border-slate-800 text-[11px] font-mono text-slate-400 flex items-center justify-between">
        <span>AUTO-ESCALATION THRESHOLD: 120s</span>
        <span className="text-emerald-400 font-semibold">ALL EDGE BOTNETS BLOCKED</span>
      </div>
    </Card>
  );
}
