import { describeFieldValue } from '../../lib/activityLanguage';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { useStore } from '../../store/useStore';
import { AlertCircle, ShieldCheck, Zap, Sparkles } from 'lucide-react';

export function IncidentCards() {
  const { incidents, neutralizeIncident } = useStore();

  return (
    <Card className="w-full justify-between">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-400" />
          <h3 className="text-sm font-bold font-mono text-white tracking-wide uppercase">
            Active Security Incidents &amp; AI Countermeasures
          </h3>
        </div>
        <Badge variant="error" size="sm">
          {incidents.filter(i => i.status !== 'resolved').length} UNRESOLVED INCIDENTS
        </Badge>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {incidents.map((incident) => (
          <div
            key={incident.id}
            className={`p-3.5 rounded-xl border text-xs font-mono flex flex-col justify-between ${
              incident.status === 'resolved'
                ? 'bg-slate-900/40 border-slate-800 opacity-70'
                : incident.severity === 'critical'
                ? 'bg-rose-950/20 border-rose-500/40 glass-glow-rose'
                : incident.severity === 'high'
                ? 'bg-amber-950/20 border-amber-500/30'
                : 'bg-slate-900/80 border-slate-800'
            }`}
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="font-bold text-slate-200">{incident.id}</span>
                <div className="flex items-center gap-1.5">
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
                    {describeFieldValue('severity', incident.severity)}
                  </Badge>
                  <Badge
                    variant={incident.status === 'resolved' ? 'success' : 'outline'}
                    size="sm"
                  >
                    {describeFieldValue('status', incident.status)}
                  </Badge>
                </div>
              </div>

              <div className="font-bold text-slate-100 mb-1.5 leading-snug">
                {incident.title}
              </div>

              <div className="text-[11px] text-slate-400 space-y-1 mb-3">
                <div>VECTOR: <strong className="text-sky-400">{incident.vector}</strong></div>
                <div>AFFECTED: <strong className="text-slate-200">{incident.affectedNodes} Nodes</strong></div>
              </div>

              <div className="p-2 rounded-lg bg-[#080c16] border border-slate-800/80 mb-3">
                <div className="flex items-center gap-1.5 text-cyan-300 font-bold text-[10px] uppercase mb-0.5">
                  <Sparkles className="w-3 h-3 text-cyan-400" />
                  AI Suggested Defense
                </div>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  {incident.aiSuggestedAction}
                </p>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between">
              <span className="text-[10px] text-slate-500">DETECTED: {incident.detectedAt}</span>
              {incident.status !== 'resolved' ? (
                <Button
                  size="sm"
                  variant={incident.severity === 'critical' ? 'danger' : 'cyber'}
                  onClick={() => neutralizeIncident(incident.id)}
                  className="text-[11px] py-1 px-3"
                  leftIcon={<ShieldCheck className="w-3 h-3" />}
                >
                  Neutralize Threat
                </Button>
              ) : (
                <span className="text-emerald-400 font-bold text-[11px] flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5" /> CONTAINED
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
