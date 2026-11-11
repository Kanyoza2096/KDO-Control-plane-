import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { AwaitingTelemetry } from '../../components/ui/AwaitingTelemetry';
import { useBackendQuery } from '../../hooks/useBackendQuery';
import { api } from '../../lib/apiClient';
import { Activity, Bell, Brain, ListChecks } from 'lucide-react';

/** Extract an array from a response that may be an array OR an object of items. */
function asArrayOrObjectValues(payload: any, keys: string[]): any[] {
  if (!payload) return [];
  if (Array.isArray(payload)) return payload;
  for (const k of keys) {
    const v = payload?.[k];
    if (Array.isArray(v)) return v;
    // If the key is an object (e.g. capabilities map), convert to values.
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      return Object.entries(v).map(([id, raw]: [string, any]) => 
        raw && typeof raw === 'object' ? { id, ...raw } : { id, value: raw }
      );
    }
  }
  return [];
}

function pick(payload: any, keys: string[]): any {
  for (const k of keys) if (payload?.[k] != null) return payload[k];
  return null;
}

export function DirectorOperationalPanels() {
  const summary = useBackendQuery(['director','summary'],()=>api.getDirectorSummary());
  const alerts = useBackendQuery(['director','alerts'],()=>api.getDirectorAlerts(20));
  const diagnostics = useBackendQuery(['director','diagnostics'],()=>api.getDirectorDiagnostics());
  const capabilities = useBackendQuery(['director','capabilities'],()=>api.getDirectorCapabilities());

  // Fix: capabilities is an OBJECT map, not an array.
  const capabilityRows = asArrayOrObjectValues(capabilities.data, ['capabilities', 'items', 'data']);
  
  // Fix: alerts may return an array directly (empty) or nested under `alerts`.
  const alertRows = asArrayOrObjectValues(alerts.data, ['alerts', 'items', 'data']);

  // Fix: summary is a STRING (markdown), not an object of fields.
  const summaryData = summary.data?.data ?? summary.data ?? {};
  const summaryText = typeof summaryData?.summary === 'string' ? summaryData.summary : '';

  // Fix: diagnostics doesn't return status/health/etc. directly; derive from its shape.
  const diagData = diagnostics.data?.data ?? diagnostics.data ?? {};
  const diagRootCause = diagData?.root_cause;
  const diagEvidence = diagData?.evidence_gate ?? {};
  // Absence of a root cause is not proof of nominal health. Only explicit
  // backend fields may assert status/health; otherwise retain UNKNOWN.
  const diagStatus = typeof diagData?.status === 'string' ? diagData.status : 'unknown';
  const diagHealth = typeof diagData?.health === 'string' ? diagData.health : 'unknown';
  const diagDegraded = Array.isArray(diagEvidence?.rejected) ? diagEvidence.rejected.length : null;

  return <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
    {/* ── Executive Summary ─────────────────────────────────── */}
    <Card>
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Brain className="w-4 h-4 text-violet-400"/>
          <span className="font-mono text-sm font-bold text-white uppercase">Executive summary</span>
        </div>
        <Badge variant={summary.isError?'danger':'cyan'} size="sm">
          {summary.isLoading?'…':summary.isError?'ERROR':'LIVE QUERY'}
        </Badge>
      </div>
      {summary.isError ? (
        <AwaitingTelemetry error="Director summary endpoint is unreachable" />
      ) : summary.isLoading ? (
        <AwaitingTelemetry label="Loading executive summary" />
      ) : !summaryText ? (
        <AwaitingTelemetry label="Executive summary unavailable" detail="The Director has not produced a summary yet." />
      ) : (
        <div className="text-xs text-slate-300 leading-relaxed whitespace-pre-wrap max-h-64 overflow-y-auto font-mono">
          {summaryText}
        </div>
      )}
    </Card>

    {/* ── Alerts ─────────────────────────────────────────────── */}
    <Card>
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Bell className="w-4 h-4 text-amber-400"/>
          <span className="font-mono text-sm font-bold text-white uppercase">Alerts</span>
        </div>
        <Badge variant={alerts.isLoading || alerts.isError ? 'secondary' : alertRows.length ? 'warning' : 'success'} size="sm">
          {alerts.isLoading ? '…' : alerts.isError ? 'UNKNOWN' : `${alertRows.length} observed`}
        </Badge>
      </div>
      {alerts.isError ? (
        <AwaitingTelemetry error="Director alerts endpoint is unreachable" />
      ) : alerts.isLoading ? (
        <AwaitingTelemetry label="Loading alerts" />
      ) : !alertRows.length ? (
        <AwaitingTelemetry label="No alerts reported" detail="Director has not generated any alerts." />
      ) : (
        <div className="space-y-2 max-h-44 overflow-y-auto">
          {alertRows.map((a: any, i: number) => (
            <div key={String(a.id ?? i)} className="rounded-lg bg-slate-950/50 border border-white/5 p-2.5">
              <div className="flex gap-2 items-center">
                <Badge variant={/critical|high|error/i.test(String(a.severity ?? a.level))?'danger':'warning'} size="sm">
                  {String(a.severity ?? a.level ?? 'alert')}
                </Badge>
                <span className="text-xs text-slate-200 break-words">
                  {String(a.title ?? a.message ?? a.name ?? a.id ?? 'alert')}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>

    {/* ── Diagnostics ────────────────────────────────────────── */}
    <Card>
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-cyan-400"/>
          <span className="font-mono text-sm font-bold text-white uppercase">Diagnostics</span>
        </div>
        <Badge variant={diagnostics.isError?'danger':'cyan'} size="sm">
          {diagnostics.isLoading?'…':diagnostics.isError?'ERROR':'CONNECTED'}
        </Badge>
      </div>
      {diagnostics.isError ? (
        <AwaitingTelemetry error="Director diagnostics endpoint is unreachable" />
      ) : diagnostics.isLoading ? (
        <AwaitingTelemetry label="Loading diagnostics" />
      ) : (
        <div className="space-y-2 text-xs font-mono">
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-lg bg-slate-950/50 border border-white/5 p-2">
              <span className="text-slate-500">status</span>
              <div className="text-slate-200 mt-1 break-words">{diagStatus}</div>
            </div>
            <div className="rounded-lg bg-slate-950/50 border border-white/5 p-2">
              <span className="text-slate-500">health</span>
              <div className="text-slate-200 mt-1 break-words">{diagHealth}</div>
            </div>
            <div className="rounded-lg bg-slate-950/50 border border-white/5 p-2">
              <span className="text-slate-500">root cause</span>
              <div className="text-slate-200 mt-1 break-words">{diagRootCause ?? (diagData && Object.prototype.hasOwnProperty.call(diagData, 'root_cause') ? 'none observed' : 'UNKNOWN')}</div>
            </div>
            <div className="rounded-lg bg-slate-950/50 border border-white/5 p-2">
              <span className="text-slate-500">degraded evidence</span>
              <div className="text-slate-200 mt-1 break-words">{diagDegraded == null ? 'UNKNOWN' : `${diagDegraded} rejected`}</div>
            </div>
          </div>
          <div className="text-[11px] text-slate-500">
            Source: /director/diagnostics. No synthetic diagnostic findings are inserted.
          </div>
        </div>
      )}
    </Card>

    {/* ── Capability Registry ────────────────────────────────── */}
    <Card>
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <ListChecks className="w-4 h-4 text-emerald-400"/>
          <span className="font-mono text-sm font-bold text-white uppercase">Capability registry</span>
        </div>
        <Badge variant={capabilityRows.length?'success':'secondary'} size="sm">
          {capabilities.isLoading?'…':`${capabilityRows.length} exposed`}
        </Badge>
      </div>
      {capabilities.isError ? (
        <AwaitingTelemetry error="Director capabilities endpoint is unreachable" />
      ) : capabilities.isLoading ? (
        <AwaitingTelemetry label="Loading capabilities" />
      ) : !capabilityRows.length ? (
        <AwaitingTelemetry label="No capabilities reported" />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-44 overflow-y-auto">
          {capabilityRows.map((c: any, i: number) => {
            const name = String(c.name ?? c.id ?? `capability-${i}`);
            const enabled = c.enabled === true;
            const ready = c.ready === true;
            const authority = String(c.authority ?? c.effective_authority ?? '—');
            return (
              <div key={name} className="rounded-lg bg-slate-950/50 border border-white/5 p-2.5 text-xs font-mono">
                <div className="flex items-center gap-1.5">
                  <span className={`h-1.5 w-1.5 rounded-full ${ready ? 'bg-emerald-400' : (enabled ? 'bg-amber-400' : 'bg-slate-600')}`} />
                  <span className="text-slate-200 break-words">{name}</span>
                </div>
                <div className="mt-1 text-[11px] text-slate-500">
                  {enabled ? 'enabled' : 'disabled'} · {ready ? 'ready' : 'not ready'} · {authority}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  </div>;
}
