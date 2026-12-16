import { useMemo, useState } from 'react';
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
  RefreshCw,
} from 'lucide-react';
import type { SecurityIncident } from '../../types';
import { describeFieldValue } from '../../lib/activityLanguage';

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
  const [incidentSearch, setIncidentSearch] = useState('');
  const [incidentScope, setIncidentScope] = useState<'all' | 'open' | 'resolved'>('open');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const visibleIncidents = useMemo(() => {
    const needle = incidentSearch.trim().toLowerCase();
    return incidents.filter((incident) => {
      const matchesScope = incidentScope === 'all' || (incidentScope === 'resolved' ? incident.status === 'resolved' : incident.status !== 'resolved');
      const matchesSearch = !needle || [incident.id, incident.title, incident.vector, incident.severity, incident.status, incident.aiSuggestedAction].some((value) => String(value ?? '').toLowerCase().includes(needle));
      return matchesScope && matchesSearch;
    });
  }, [incidents, incidentSearch, incidentScope]);

  const setStep = (id: string, step: Step) =>
    setSteps((prev) => ({ ...prev, [id]: step }));

  const refreshIncidents = async () => {
    setIsRefreshing(true);
    try {
      const result = await api.getMetaIncidents();
      const rows = Array.isArray(result) ? result : (result as any)?.incidents || (result as any)?.items || [];
      if (!Array.isArray(rows)) throw new Error('Backend response did not contain an incident list');
      const identifiedRows = rows.filter((r: any) => r && (r.id != null || r.incident_id != null));
      setIncidents(identifiedRows.map((r: any) => ({
        id: String(r.id ?? r.incident_id),
        title: String(r.title ?? r.summary ?? r.id ?? r.incident_id),
        severity: (['low', 'medium', 'high', 'critical'].includes(String(r.severity).toLowerCase()) ? String(r.severity).toLowerCase() : 'unknown') as SecurityIncident['severity'],
        status: (['investigating', 'mitigating', 'resolved', 'escalated'].includes(String(r.status).toLowerCase()) ? String(r.status).toLowerCase() : 'unknown') as SecurityIncident['status'],
        vector: String(r.vector ?? r.source ?? '—'),
        affectedNodes: r.affectedNodes == null && r.affected_nodes == null ? null : (Number.isFinite(Number(r.affectedNodes ?? r.affected_nodes)) ? Number(r.affectedNodes ?? r.affected_nodes) : null),
        detectedAt: String(r.detectedAt ?? r.detected_at ?? r.created_at ?? ''),
        mttr: r.mttr == null ? '—' : String(r.mttr),
        threatActor: r.threatActor ?? r.threat_actor,
        aiSuggestedAction: String(r.aiSuggestedAction ?? r.recommendation ?? ''),
      })));
      if (identifiedRows.length !== rows.length) showToast(`Excluded ${rows.length - identifiedRows.length} incident records without stable IDs`);
      showToast(`Incident list refreshed · ${rows.length} backend records`);
    } catch (error: any) {
      showToast(`Incident refresh FAILED: ${error?.message || 'backend unavailable'}`);
    } finally {
      setIsRefreshing(false);
    }
  };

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
        type: 'info',
        message: `Diagnosed ${incident.id}`,
        metadata: { command: 'incident.diagnose' },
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
        if (Array.isArray(rows)) {
          const verified = rows.find((r: any) => String(r.id ?? r.incident_id ?? '') === incident.id);
          const verifiedStatus = String(verified?.status ?? '').toLowerCase();
          if (verified && ['resolved', 'closed', 'neutralized'].includes(verifiedStatus)) {
            setStep(incident.id, 'done');
          } else {
            setStep(incident.id, 'failed');
            showToast(`Command accepted, but resolution is NOT verified for ${incident.id}`);
          }
          setIncidents(
            rows.filter((r: any) => r && (r.id != null || r.incident_id != null)).map((r: any) => ({
              id: String(r.id ?? r.incident_id),
              title: String(r.title ?? r.summary ?? r.id),
              severity: (['low', 'medium', 'high', 'critical'].includes(String(r.severity).toLowerCase()) ? String(r.severity).toLowerCase() : 'unknown') as SecurityIncident['severity'],
              status: (['investigating', 'mitigating', 'resolved', 'escalated'].includes(String(r.status).toLowerCase()) ? String(r.status).toLowerCase() : 'unknown') as SecurityIncident['status'],
              vector: String(r.vector ?? r.source ?? '—'),
              affectedNodes: r.affectedNodes == null && r.affected_nodes == null ? null : (Number.isFinite(Number(r.affectedNodes ?? r.affected_nodes)) ? Number(r.affectedNodes ?? r.affected_nodes) : null),
              detectedAt: String(r.detectedAt ?? r.detected_at ?? r.created_at ?? ''),
              mttr: String(r.mttr ?? '—'),
              threatActor: r.threatActor ?? r.threat_actor,
              aiSuggestedAction: String(r.aiSuggestedAction ?? r.recommendation ?? ''),
            }))
          );
        } else {
          setStep(incident.id, 'failed');
          showToast(`Command accepted, but verification response was invalid for ${incident.id}`);
        }
      } catch {
        setStep(incident.id, 'failed');
        showToast(`Command accepted, but backend verification failed for ${incident.id}`);
      }
      addActivity({
        source: 'owner',
        type: 'info',
        message: `Incident resolution command submitted for ${incident.id}; verify incident status in backend`,
        metadata: { command: 'incident.remediate' },
      });
    } catch (err: any) {
      setStep(incident.id, 'failed');
      showToast(`Resolution FAILED: ${err?.message || 'error'}`);
      addActivity({
        source: 'owner',
        type: 'error',
        message: `Incident resolution failed for ${incident.id}`,
        metadata: { command: 'incident.remediate' },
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
      const latest = await api.getMetaIncidents();
      const rows = Array.isArray(latest) ? latest : (latest as any)?.incidents || (latest as any)?.items || [];
      const verified = Array.isArray(rows) ? rows.find((row: any) => String(row?.id ?? row?.incident_id ?? '') === incident.id) : null;
      const verifiedStatus = String(verified?.status ?? '').toLowerCase();
      if (!verified || !['resolved', 'closed', 'neutralized'].includes(verifiedStatus)) {
        setStep(incident.id, 'failed');
        showToast(`Command accepted, but resolution is NOT verified for ${incident.id}`);
        return;
      }
      setIncidents(incidents.map((i) => i.id === incident.id ? { ...i, status: 'resolved' } : i));
      showToast(`Resolution verified by backend for ${incident.id}`);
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
          <div className="flex items-center gap-2">
            <Badge variant={incidents.some((i) => i.status !== 'resolved') ? 'error' : 'default'} size="sm">
              {incidents.filter((i) => i.status !== 'resolved').length} open
            </Badge>
            <Button type="button" size="sm" variant="outline" disabled={isRefreshing} onClick={() => void refreshIncidents()} leftIcon={<RefreshCw className={`h-3 w-3 ${isRefreshing ? 'animate-spin' : ''}`} />}>
              {isRefreshing ? 'Refreshing' : 'Refresh'}
            </Button>
          </div>
        </div>

        <div className="kdo-incident-controls" aria-label="Incident feed filters">
          <label className="kdo-incident-search"><Search className="h-3.5 w-3.5" /><input aria-label="Search incidents" value={incidentSearch} onChange={(event) => setIncidentSearch(event.target.value)} placeholder="Search ID, title, vector…" /></label>
          <div className="kdo-incident-scopes" role="group" aria-label="Incident status filter">
            {(['open', 'all', 'resolved'] as const).map((scope) => {
              const count = incidents.filter((incident) => scope === 'all' || (scope === 'resolved' ? incident.status === 'resolved' : incident.status !== 'resolved')).length;
              return <button type="button" key={scope} className={incidentScope === scope ? 'is-active' : ''} aria-pressed={incidentScope === scope} onClick={() => setIncidentScope(scope)}>{scope} <span aria-label={`${count} incidents`}>{count}</span></button>;
            })}
          </div>
        </div>
        <div className="kdo-incident-result-meta" aria-live="polite">
          <span>Showing {visibleIncidents.length} of {incidents.length} incidents</span>
          {(incidentSearch || incidentScope !== 'open') && <button type="button" onClick={() => { setIncidentSearch(''); setIncidentScope('open'); }}>Reset filters</button>}
        </div>

        <div className="space-y-3 overflow-y-auto max-h-[360px] pr-1">
          {incidents.length === 0 && (
            <AwaitingTelemetry
              label="No incidents in store"
              detail="Load from backend meta/guardian — not simulated"
              className="border-0 bg-transparent py-10"
            />
          )}

          {incidents.length > 0 && visibleIncidents.length === 0 && <div className="kdo-incident-no-results">No incidents match this view. Try another status or search term.</div>}
          {visibleIncidents.map((incident) => {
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
                    <span className="font-bold text-slate-100 shrink-0">Incident</span>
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
                    {describeFieldValue('severity', incident.severity)}
                  </Badge>
                </div>

                <details className="mb-2 text-[10px] text-slate-500"><summary className="cursor-pointer">Technical incident reference</summary><code className="mt-1 block break-all">{incident.id}</code></details>
                <div className="text-[11px] text-slate-400 space-y-1 mb-2 bg-[#080c16] p-2 rounded-lg">
                  <div>Current status: {describeFieldValue('status', incident.status)}</div>
                  <div>Source: {describeFieldValue('type', incident.vector || 'Not supplied')}</div>
                  {incident.aiSuggestedAction && (
                    <div className="text-cyan-300/80">Suggested: {incident.aiSuggestedAction}</div>
                  )}
                  {diagnosis[incident.id] && (
                    <div className="text-amber-200/90">Diagnosis: {diagnosis[incident.id]}</div>
                  )}
                  {step !== 'idle' && (
                    <div className="text-slate-500">Response progress: {describeFieldValue('status', step)}</div>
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
