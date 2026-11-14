import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { useStore } from '../../store/useStore';
import { Terminal, Cpu, Play } from 'lucide-react';
import { api } from '../../lib/apiClient';
import { useBackendQuery } from '../../hooks/useBackendQuery';
import { runGovernedCommand } from '../../lib/controlPlaneCommands';
import { confirmAction } from '../../store/useConfirmStore';

export function MetaEngineHeader() {
  const { showToast, addActivity } = useStore();
  const statusQuery = useBackendQuery(['meta', 'status'], () => api.getMetaStatus());
  const statusPayload: any = statusQuery.data?.data ?? statusQuery.data ?? {};
  const backendStatus = typeof statusPayload.status === 'string' ? statusPayload.status : typeof statusPayload.state === 'string' ? statusPayload.state : null;
  const statusLabel = statusQuery.isError ? (statusQuery.data ? 'STALE SNAPSHOT' : 'UNAVAILABLE') : statusQuery.isLoading ? 'CHECKING' : backendStatus ? backendStatus.toUpperCase() : 'UNKNOWN';

  const handleRebalance = async () => {
    const ok = await confirmAction({
      title: 'Run Meta heal / rebalance',
      body: 'This calls POST /meta/heal on the Kanyoza backend and may restart or rebind engines.',
      confirmLabel: 'Run heal',
      danger: true,
      minRole: 'admin',
    });
    if (!ok) return;
    try {
      const result = await runGovernedCommand('meta.heal');
      if (!result.ok) throw new Error(result.message);
      const res: any = result;
      addActivity({
        source: 'metaengine',
        type: 'success',
        message: 'Meta heal executed via control plane',
        metadata: { command: 'META_HEAL' },
      });
      showToast(
        `MetaEngine: ${(res as any)?.actions?.join?.(', ') || (res as any)?.message || 'heal completed'}`
      );
    } catch (err: any) {
      showToast(`Rebalance failed: ${err.message}`);
    }
  };

  const handleDiagnose = async () => {
    const ok = await confirmAction({
      title: 'Run Meta diagnosis',
      body: 'This calls POST /meta/diagnose on the backend (read-mostly, but may load the system).',
      confirmLabel: 'Diagnose',
      danger: false,
      minRole: 'operator',
    });
    if (!ok) return;
    try {
      const result = await runGovernedCommand('meta.diagnose');
      if (!result.ok) throw new Error(result.message);
      const res: any = result;
      showToast(
        `Diagnosis complete: ${(res as any)?.count ?? (res as any)?.diagnoses?.length ?? '—'} issue(s) evaluated`
      );
    } catch (err: any) {
      showToast(`Diagnosis failed: ${err.message}`);
    }
  };

  return (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-800/80">
      <div>
        <div className="flex items-center gap-2.5">
          <h1 className="text-xl md:text-2xl font-bold tracking-tight text-white font-mono flex items-center gap-2">
            <Terminal className="w-6 h-6 text-rose-400" />
            META ENGINE
          </h1>
          <Badge variant={statusQuery.isError ? (statusQuery.data ? "warning" : "danger") : backendStatus ? "success" : "secondary"} liveDot={!statusQuery.isError && Boolean(backendStatus)}>
            {statusLabel}
          </Badge>
        </div>
        <p className="text-xs text-slate-400 font-mono mt-0.5">
          Overseer status, diagnose, and heal — data from the Kanyoza backend only
        </p>
      </div>

      <div className="flex items-center gap-2.5">
        <Button
          variant="outline"
          size="sm"
          onClick={() => void handleDiagnose()}
          leftIcon={<Cpu className="w-3.5 h-3.5" />}
          className="text-xs font-mono"
        >
          Run Diagnostics
        </Button>
        <Button
          variant="primary"
          size="sm"
          onClick={() => void handleRebalance()}
          leftIcon={<Play className="w-3.5 h-3.5" />}
          className="text-xs font-mono"
        >
          Auto-Heal
        </Button>
      </div>
    </div>
  );
}
