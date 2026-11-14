import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { AwaitingTelemetry, asList } from '../../components/ui/AwaitingTelemetry';
import { useBackendQuery } from '../../hooks/useBackendQuery';
import { api } from '../../lib/apiClient';
import { runGovernedCommand } from '../../lib/controlPlaneCommands';
import { AlertTriangle, Crosshair, Wrench } from 'lucide-react';
import { useStore } from '../../store/useStore';

export function MetaIncidentDesk() {
  const qc = useQueryClient();
  const showToast = useStore((state) => state.showToast);
  const [busy, setBusy] = useState('');
  const { data, isLoading, isError } = useBackendQuery(['meta', 'incidents'], () => api.getMetaIncidents());
  const rows = asList(data, ['incidents', 'items', 'data']);

  const dispatch = async (id: string, command: 'meta.incident.resolve' | 'meta.diagnose' | 'meta.heal') => {
    setBusy(`${command}:${id}`);
    try {
      const result = await runGovernedCommand(command, id ? { incident_id: id } : {});
      if (!result.ok) throw new Error(result.message);
      await qc.invalidateQueries({ queryKey: ['meta', 'incidents'] });
      await qc.invalidateQueries({ queryKey: ['meta', 'status'] });
      showToast(result.message || 'Meta command accepted by the backend.');
    } catch (e: any) {
      // Keep failure visible in the governed command result surface elsewhere; this panel stays data-only.
      showToast(`Meta command failed: ${e?.message || 'backend error'}`);
    } finally { setBusy(''); }
  };

  return <Card className="lg:col-span-2">
    <div className="flex items-center justify-between gap-2 mb-3">
      <div className="flex items-center gap-2"><AlertTriangle className="w-4 h-4 text-amber-400" /><span className="font-mono text-sm font-bold text-white uppercase">Incident & recovery desk</span></div>
      <Badge variant={isError ? (rows.length ? 'warning' : 'danger') : rows.length ? 'warning' : 'success'} size="sm">{isLoading && !rows.length ? '…' : isError ? (rows.length ? 'STALE SNAPSHOT' : 'UNAVAILABLE') : `${rows.length} observed`}</Badge>
    </div>
    {isError && !rows.length ? <AwaitingTelemetry error="Meta incident endpoint is unreachable" /> : isLoading && !rows.length ? <AwaitingTelemetry label="Loading incident telemetry" /> : !rows.length ? <AwaitingTelemetry label="No meta incidents reported" detail="The backend returned no incident rows." /> : <>{isError && <div className="mb-2 text-[10px] text-amber-300">Refresh failed · incident rows are retained as stale evidence; mutations are disabled until refreshed.</div>}<div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
      {rows.map((row: any, i: number) => {
        const id = String(row.id ?? row.incident_id ?? i);
        const status = String(row.status ?? row.state ?? 'unknown');
        const resolved = /resolved|closed/i.test(status);
        return <div key={id} className="rounded-xl border border-white/5 bg-slate-950/50 p-3">
          <div className="flex items-start gap-2">
            <div className="flex-1 min-w-0"><div className="font-mono text-sm text-slate-100 break-words">{String(row.title ?? row.name ?? row.message ?? id)}</div><div className="mt-1 text-[11px] text-slate-500 font-mono break-words">{String(row.description ?? row.detail ?? row.cause ?? 'No additional detail exposed')}</div></div>
            <Badge variant={resolved ? 'success' : 'warning'} size="sm">{status}</Badge>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {!resolved && <Button size="sm" variant="outline" disabled={busy !== '' || isError} onClick={() => void dispatch(id, 'meta.incident.resolve')} leftIcon={<Crosshair className="w-3 h-3" />}>{busy === `meta.incident.resolve:${id}` ? 'Resolving…' : 'Resolve'}</Button>}
            <Button size="sm" variant="secondary" disabled={busy !== '' || isError} onClick={() => void dispatch(id, 'meta.diagnose')} leftIcon={<Crosshair className="w-3 h-3" />}>{busy === `meta.diagnose:${id}` ? 'Diagnosing…' : 'Diagnose'}</Button>
            {!resolved && <Button size="sm" variant="cyber" disabled={busy !== '' || isError} onClick={() => void dispatch(id, 'meta.heal')} leftIcon={<Wrench className="w-3 h-3" />}>{busy === `meta.heal:${id}` ? 'Healing…' : 'Heal'}</Button>}
          </div>
        </div>;
      })}
    </div></>}
  </Card>;
}
