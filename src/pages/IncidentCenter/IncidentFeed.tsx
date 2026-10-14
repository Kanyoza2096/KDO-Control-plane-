import { useState } from 'react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { AwaitingTelemetry } from '../../components/ui/AwaitingTelemetry';
import { useStore } from '../../store/useStore';
import { api } from '../../lib/apiClient';
import { runGovernedCommand } from '../../lib/controlPlaneCommands';
import { confirmAction } from '../../store/useConfirmStore';
import {
  AlertTriangle,
  Stethoscope,
  ShieldCheck,
  CheckCircle2,
  Play,
  Search,
} from 'lucide-react';
import type { SecurityIncident } from '../../types';

/**
 * Incident triage with explicit remediation lifecycle:
 * Detect → Diagnose → Recommend → Policy → Approve → Execute → Verify
 * Never pretends a failed command is success.
 */

type Step = 'idle' | 'diagnosing' | 'ready' | 'executing' | 'verifying' | 'done' | 'failed';

export function IncidentFeed() {
  const incidents = useStore((s) => s.incidents);
  const neutralizeIncident = useStore((s) => s.neutralizeIncident);
  const showToast = useStore((s) => s.showToast);
  const setIncidents = useStore((s) => s.setIncidents);
  const addActivity = useStore((s) => s.addActivity);

  const [steps, setSteps] = useState<Record<string, Step>>({});
  const [diagnosis, setDiagnosis] = useState<Record<string, string>>({});

  const setStep = (id: string, step: Step) =>
    setSteps((prev) => ({ ...prev, [id]: step }));

  const runDiagnose = async (incident: SecurityIncident) => {
    setStep(incident.id, 'diagnosing');
    try {
      // Prefer meta diagnose scoped to incident when backend supports it
      let note = incident.aiSuggestedAction || '';
      try {
        const result = await runGovernedCommand('meta.diagnose');
        if (!result.ok) throw new Error(result.message);
        const res: any = result;
        const detail =
          (res as any)?.summary ||
          (res as any)?.diagnosis ||
          (res as any)?.message ||
          '';
        if (detail) note = String(detail);
      } catch {
        // Fall back to incident-local suggestion only
      }
      if (!note) note = 'No diagnosis payload from backend — operator review required';
      setDiagnosis((prev) => ({ ...prev, [incident.id]: note }));
      setStep(incident.id, 'ready');
      addActivity({
        source: 'guardian',
        type: 'incident.diagnose',
        message: `Diagnosed ${incident.id}`,
        status: 'info',
      });
      showToast(`Diagnosis ready for ${incident.id}`);
    } catch (err: any) {
      setStep(incident.id, 'failed');
      showToast(`Diagnose FAILED: ${err?.message || 'error'}`);
    }
  };

  const runRemediate = async (incident: SecurityIncident) => {
    const ok = await confirmAction({
      title: `Remediate ${incident.id}`,
      body: [
        incident.title,
        diagnosis[incident.id] ? `Diagnosis: ${diagnosis[incident.id]}` : null,
        '',
        'Lifecycle: Approve → Execute resolve → Verify',
        'On failure the UI reports FAILED — not resolved.',
      ]
        .filter(Boolean)
        .join('\n'),
      confirmLabel: 'Resolve incident',
      danger: true,
      minRole: 'operator',
    });
    if (!ok) return;

    setStep(incident.id, 'executing');
    try {
      // The KCPG command path is authoritative; do not fall back to a direct mutation.
      const result = await runGovernedCommand('meta.incident.resolve', { incident_id: incident.id });
      if (!result.ok) throw new Error(result.message);
      setStep(incident.id, 'verifying');
      // Verify: re-fetch meta incidents if available
      try {
        const list = await api.getMetaIncidents();
        const rows = Array.isArray(list)
          ? list
          : (list as any)?.incidents || (list as any)?.items || [];
        if (Array.isArray(rows) && rows.length) {
          setIncidents(
            rows.map((r: any) => ({
              id: String(r.id ?? r.incident_id),
              title: String(r.title ?? r.summary ?? r.id),
              severity: (r.severity ?? 'medium') as SecurityIncident['severity'],
              status: (r.status ?? 'investigating') as SecurityIncident['status'],
              vector: String(r.vector ?? r.source ?? '—'),
              affectedNodes: Number(r.affectedNodes ?? r.affected_nodes ?? 0),
              detectedAt: String(r.detectedAt ?? r.detected_at ?? r.created_at ?? ''),
              mttr: String(r.mttr ?? '—'),
              threatActor: r.threatActor ?? r.threat_actor,
              aiSuggestedAction: String(r.aiSuggestedAction ?? r.recommendation ?? ''),
            }))
          );
        }
      } catch {
        /* verification optional */
      }
      setStep(incident.id, 'done');
      addActivity({
        source: 'owner',
        type: 'incident.remediate',
        message: `Incident resolution command executed for ${incident.id}`,
        status: 'success',
      });
    } catch (err: any) {
      setStep(incident.id, 'failed');
      showToast(`Resolution FAILED: ${err?.message || 'error'}`);
      addActivity({
        source: 'owner',
        type: 'incident.remediate',
        message: `Incident resolution failed for ${incident.id}`,
        status: 'error',
      });
    }
  };

  const runResolve = async (incident: SecurityIncident) => {
    const ok = await confirmAction({
      title: `Mark resolved ${incident.id}`,
      body: 'POST resolve to backend. Failure will not mark local state resolved.',
      confirmLabel: 'Resolve',
      danger: false,
      minRole: 'operator',
    });
    if (!ok) return;
    try {
      const result = await runGovernedCommand('meta.incident.resolve', { incident_id: incident.id });
      if (!result.ok) throw new Error(result.message);
      setIncidents(
        incidents.map((i) =>
          i.id === incident.id ? { ...i, status: 'resolved' } : i
        )
      );
      showToast(`Resolved ${incident.id} through governed incident command`);
      setStep(incident.id, 'done');
    } catch (err: any) {
      showToast(`Resolve FAILED: ${err?.message || 'error'}`);
      setStep(incident.id, 'failed');
    }
  };

  return (
    <Card className="h-full justify-between" glow="rose">
      <div>
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-orange-400" />
            <h2 className="text-sm font-bold font-mono text-white tracking-wide uppercase">
              Incident triage
            </h2>
          </div>
          <Badge variant={incidents.some((i) => i.status !== 'resolved') ? 'error' : 'default'} size="sm">
            {incidents.filter((i) => i.status !== 'resolved').length} open
          </Badge>
        </div>

        <div className="space-y-3 overflow-y-auto max-h-[360px] pr-1">
          {incidents.length === 0 && (
            <AwaitingTelemetry
              label="No incidents in store"
              detail="Load from backend meta/guardian — not simulated"
              className="border-0 bg-transparent py-10"
            />
          )}

          {incidents.map((incident) => {
            const isResolved = incident.status === 'resolved';
            const step = steps[incident.id] || 'idle';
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
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-bold text-slate-100 shrink-0">{incident.id}</span>
                    <span className="text-slate-300 font-semibold truncate">{incident.title}</span>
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
                    {String(incident.severity).toUpperCase()}
                  </Badge>
                </div>

                <div className="text-[11px] text-slate-400 space-y-1 mb-2 bg-[#080c16] p-2 rounded-lg">
                  <div>Status: {incident.status}</div>
                  <div>Vector: {incident.vector || '—'}</div>
                  {incident.aiSuggestedAction && (
                    <div className="text-cyan-300/80">Suggested: {incident.aiSuggestedAction}</div>
                  )}
                  {diagnosis[incident.id] && (
                    <div className="text-amber-200/90">Diagnosis: {diagnosis[incident.id]}</div>
                  )}
                  {step !== 'idle' && (
                    <div className="text-slate-500">Lifecycle: {step}</div>
                  )}
                </div>

                {!isResolved && (
                  <div className="flex flex-wrap gap-1.5">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={step === 'diagnosing'}
                      onClick={() => runDiagnose(incident)}
                      leftIcon={<Stethoscope className="w-3 h-3" />}
                      className="text-[10px]"
                    >
                      Diagnose
                    </Button>
                    <Button
                      size="sm"
                      variant="cyber"
                      disabled={step === 'executing'}
                      onClick={() => runRemediate(incident)}
                      leftIcon={<Play className="w-3 h-3" />}
                      className="text-[10px]"
                    >
                      Remediate
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => runResolve(incident)}
                      leftIcon={<CheckCircle2 className="w-3 h-3" />}
                      className="text-[10px]"
                    >
                      Resolve
                    </Button>
                  </div>
                )}

                {isResolved && (
                  <div className="flex items-center gap-1.5 text-emerald-400 text-[11px]">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Resolved
                  </div>
                )}
                {step === 'failed' && (
                  <div className="mt-1.5 text-rose-400 text-[11px] flex items-center gap-1">
                    <Search className="w-3 h-3" />
                    Last action FAILED — verify backend state
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </Card>
  );
}
