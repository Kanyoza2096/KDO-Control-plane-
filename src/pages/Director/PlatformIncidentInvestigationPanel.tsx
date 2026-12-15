import { useEffect, useMemo, useState } from 'react';
import { Activity, AlertTriangle, RefreshCw, ShieldCheck } from 'lucide-react';
import { api } from '../../lib/apiClient';
import { useBackendQuery } from '../../hooks/useBackendQuery';
import { Badge } from '../../components/ui/Badge';
import { Card } from '../../components/ui/Card';

type RecordValue = Record<string, any>;

function unwrap(value: any): any { return value?.data ?? value; }
function record(value: any): RecordValue { return value && typeof value === 'object' && !Array.isArray(value) ? value : {}; }
function list(value: any): any[] { return Array.isArray(value) ? value : []; }
function text(value: any, fallback = '—'): string { return typeof value === 'string' && value.trim() ? value : fallback; }
function stamp(value: any): string {
  if (!value) return 'Time not supplied';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString();
}

export function PlatformIncidentInvestigationPanel({ authorized }: { authorized: boolean }) {
  const [selectedMissionId, setSelectedMissionId] = useState('');
  const index = useBackendQuery(
    ['director', 'platform-incidents'],
    () => api.getDirectorPlatformIncidents(50, 0),
    { enabled: authorized, refetchInterval: 30_000 },
  );
  const incidents = list(record(unwrap(index.data)).incidents);
  useEffect(() => {
    if (!incidents.length) {
      if (selectedMissionId) setSelectedMissionId('');
      return;
    }
    if (!selectedMissionId || !incidents.some((item) => String(item?.mission_id) === selectedMissionId)) {
      setSelectedMissionId(String(incidents[0]?.mission_id ?? ''));
    }
  }, [incidents, selectedMissionId]);

  const detail = useBackendQuery(
    ['director', 'platform-incident-control', selectedMissionId],
    () => api.getDirectorPlatformIncidentControl(selectedMissionId, 200),
    { enabled: authorized && Boolean(selectedMissionId), refetchInterval: 30_000 },
  );
  const projection = record(unwrap(detail.data));
  const incident = record(projection.incident);
  const specialists = list(projection.specialists);
  const evidenceRefs = list(projection.evidence_refs);

  if (!authorized) return null;
  return <Card variant="bordered" className="min-w-0 p-4 md:p-5">
    <div className="flex min-w-0 flex-wrap items-start justify-between gap-3">
      <div className="flex min-w-0 items-start gap-2">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300"/>
        <div className="min-w-0">
          <div className="text-xs font-semibold text-slate-100">Platform incident investigations</div>
          <div className="mt-0.5 text-[10px] leading-relaxed text-slate-500">Platform-scoped Director investigations · read-only evidence · platform operator access</div>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <Badge variant="warning">ADVISORY ONLY</Badge>
        <button type="button" onClick={() => { void index.refetch(); if (selectedMissionId) void detail.refetch(); }} className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1.5 text-[10px] text-slate-300 hover:bg-white/5">
          <RefreshCw className="h-3 w-3"/> Refresh
        </button>
      </div>
    </div>

    {index.isLoading ? <p className="mt-4 text-xs text-slate-500">Loading platform incident records…</p>
      : index.error ? <p role="alert" className="mt-4 rounded-lg border border-rose-500/20 bg-rose-500/5 p-3 text-xs text-rose-200">Platform incident index unavailable: {index.error.message}</p>
      : incidents.length === 0 ? <p className="mt-4 rounded-lg border border-white/[.07] bg-slate-900/40 p-3 text-xs text-slate-400">No platform incident investigations have been recorded. Workspace missions are listed separately in Mission Control.</p>
      : <div className="mt-4 grid min-w-0 gap-4 lg:grid-cols-[minmax(190px,0.75fr)_minmax(0,2fr)]">
        <div className="min-w-0 space-y-2">
          <label className="block text-[9px] font-semibold uppercase tracking-[.13em] text-slate-500" htmlFor="platform-incident-select">Recorded incidents · {incidents.length}</label>
          <select id="platform-incident-select" value={selectedMissionId} onChange={(event) => setSelectedMissionId(event.target.value)} className="w-full rounded-lg border border-white/10 bg-slate-950 px-3 py-2 text-xs text-slate-200">
            {incidents.map((item) => <option key={String(item.mission_id)} value={String(item.mission_id)}>{text(item?.incident?.engine, 'Platform incident')} · {text(item?.status, 'unknown')}</option>)}
          </select>
          {incidents.map((item) => <button type="button" key={String(item.mission_id)} onClick={() => setSelectedMissionId(String(item.mission_id))} className={'w-full rounded-lg border p-3 text-left transition ' + (selectedMissionId === String(item.mission_id) ? 'border-cyan-400/30 bg-cyan-400/[.06]' : 'border-white/[.07] bg-slate-950/35 hover:bg-white/[.04]')}>
            <div className="flex items-center justify-between gap-2"><span className="truncate text-[11px] font-medium text-slate-200">{text(item?.incident?.engine, 'Platform incident')}</span><Badge variant={String(item?.status) === 'partial' ? 'warning' : 'default'}>{text(item?.status, 'UNKNOWN').toUpperCase()}</Badge></div>
            <div className="mt-1 break-all font-mono text-[9px] text-slate-500">{text(item?.incident_id, text(item?.mission_id))}</div>
            <div className="mt-1 text-[9px] text-slate-500">{stamp(item?.updated_at ?? item?.created_at)}</div>
          </button>)}
        </div>
        <div className="min-w-0">
          {detail.isLoading ? <p className="text-xs text-slate-500">Loading persisted investigation…</p>
            : detail.error ? <p role="alert" className="rounded-lg border border-rose-500/20 bg-rose-500/5 p-3 text-xs text-rose-200">Investigation detail unavailable: {detail.error.message}</p>
            : <div className="space-y-3">
              <div className="rounded-xl border border-white/[.08] bg-slate-950/45 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2"><div className="text-[9px] font-semibold uppercase tracking-[.13em] text-slate-500">Incident context</div><Badge variant="warning">NO EXECUTION AUTHORITY</Badge></div>
                <div className="mt-2 text-sm font-semibold text-slate-100">{text(incident.engine, 'Platform incident')}</div>
                <p className="mt-1 text-xs leading-relaxed text-slate-300">{text(incident.message, 'No incident message was persisted.')}</p>
                <div className="mt-2 flex flex-wrap gap-3 text-[9px] text-slate-500"><span>Source · {text(incident.source)}</span><span>Mission · {text(projection.mission_status)}</span><span>Phase · {text(projection.mission_phase)}</span></div>
              </div>

              <div className="rounded-xl border border-cyan-500/15 bg-cyan-500/[.04] p-3">
                <div className="flex items-center gap-2 text-[9px] font-semibold uppercase tracking-[.13em] text-cyan-200/75"><ShieldCheck className="h-3.5 w-3.5"/> Director's final advisory decision</div>
                <p className="mt-2 whitespace-pre-wrap text-xs leading-relaxed text-slate-200">{text(projection.final_advisory_decision, 'No final Director decision event was returned; no conclusion is inferred from mission status.')}</p>
                {projection.decision_event?.created_at && <div className="mt-2 text-[9px] text-slate-500">Persisted · {stamp(projection.decision_event.created_at)}</div>}
              </div>

              <div>
                <div className="mb-2 flex items-center gap-2 text-[9px] font-semibold uppercase tracking-[.13em] text-slate-500"><Activity className="h-3.5 w-3.5"/> Specialist findings · {specialists.length}</div>
                {specialists.length ? <div className="space-y-2">{specialists.map((specialist, index) => <div key={String(specialist?.agent_id ?? index)} className="rounded-xl border border-white/[.07] bg-slate-900/45 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2"><span className="text-[11px] font-semibold text-slate-200">{text(specialist?.role, text(specialist?.engine_id, 'Investigation specialist'))}</span><Badge variant={String(specialist?.status) === 'completed' ? 'success' : 'warning'}>{text(specialist?.status, 'UNKNOWN').toUpperCase()}</Badge></div>
                  <p className="mt-2 text-[11px] leading-relaxed text-slate-300">{text(specialist?.summary, 'No specialist summary was persisted.')}</p>
                  {list(specialist?.findings).length > 0 && <div className="mt-2"><div className="text-[9px] font-semibold uppercase text-slate-500">Findings</div><ul className="mt-1 list-disc space-y-1 pl-4 text-[10px] text-slate-300">{list(specialist.findings).map((item, i) => <li key={i}>{typeof item === 'string' ? item : text(item?.summary, text(item?.finding))}</li>)}</ul></div>}
                  {list(specialist?.recommendations).length > 0 && <div className="mt-2"><div className="text-[9px] font-semibold uppercase text-slate-500">Recommended next steps</div><ul className="mt-1 list-disc space-y-1 pl-4 text-[10px] text-slate-300">{list(specialist.recommendations).map((item, i) => <li key={i}>{typeof item === 'string' ? item : text(item?.summary, text(item?.recommendation))}</li>)}</ul></div>}
                  {list(specialist?.limitations).length > 0 && <div className="mt-2"><div className="text-[9px] font-semibold uppercase text-slate-500">Limitations</div><ul className="mt-1 list-disc space-y-1 pl-4 text-[10px] text-amber-100/75">{list(specialist.limitations).map((item, i) => <li key={i}>{typeof item === 'string' ? item : text(item?.summary, text(item?.limitation))}</li>)}</ul></div>}
                  <div className="mt-2 flex flex-wrap gap-3 text-[9px] text-slate-500">{specialist?.confidence != null && <span>Confidence · {String(specialist.confidence)}</span>}{specialist?.recorded_at && <span>Recorded · {stamp(specialist.recorded_at)}</span>}<span>Engine · {text(specialist?.engine_id)}</span></div>
                  {list(specialist?.evidence).length > 0 && <div className="mt-2"><div className="text-[9px] font-semibold uppercase text-slate-500">Evidence references</div><ul className="mt-1 space-y-1">{list(specialist.evidence).map((item, i) => <li key={i} className="break-all rounded-md border border-white/[.06] bg-slate-950/60 px-2 py-1 font-mono text-[9px] text-cyan-100/80">{typeof item === 'string' ? item : text(item?.ref, text(item?.reference, text(item?.summary)))}</li>)}</ul></div>}
                </div>)}</div> : <p className="rounded-lg border border-white/[.07] p-3 text-xs text-slate-500">No specialist contribution records were returned.</p>}
              </div>

              {evidenceRefs.length > 0 && <div className="rounded-xl border border-white/[.07] p-3"><div className="text-[9px] font-semibold uppercase tracking-[.13em] text-slate-500">Mission evidence register · {evidenceRefs.length}</div><ul className="mt-2 space-y-1">{evidenceRefs.slice(0, 20).map((item, index) => <li key={index} className="break-all rounded-md bg-slate-950/60 px-2 py-1.5 font-mono text-[9px] text-cyan-100/80">{typeof item === 'string' ? item : text(item?.ref, text(item?.reference, text(item?.summary)))}</li>)}</ul></div>}
              <p className="text-[9px] leading-relaxed text-amber-100/65">This is a read-only platform investigation. Advisory findings do not approve pending tasks or authorize retries, remediation, restarts, deployments or publishing.</p>
            </div>}
        </div>
      </div>}
  </Card>;
}
