import { useState } from 'react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { runGovernedCommand, type CommandRunResult } from '../../lib/controlPlaneCommands';
import { useStore } from '../../store/useStore';
import { ScanSearch, ShieldCheck } from 'lucide-react';

export function GitHubOperationsPanel() {
  const showToast = useStore((state) => state.showToast);
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<CommandRunResult | null>(null);

  const runRepositoryScan = async () => {
    if (busy) return;
    setBusy(true);
    setOutcome(null);
    try {
      const result = await runGovernedCommand('guardian.scan');
      setOutcome(result);
      if (!result.ok) showToast('Repository security scan failed: ' + result.message);
      else if (result.lifecycle === 'completed' && result.verification === 'verified') showToast('Repository security scan verified by the backend');
      else showToast('Repository scan acknowledged; verification remains pending');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown scan error';
      setOutcome({ ok: false, message, lifecycle: 'failed', commandId: 'guardian.scan', verification: 'not_supported' });
      showToast('Repository security scan failed: ' + message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="mb-4 space-y-3 border border-cyan-400/15 bg-cyan-400/[0.025]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-cyan-300" /><div><h2 className="text-sm font-semibold text-slate-100">Repository security operations</h2><p className="mt-0.5 text-[11px] text-slate-400">Run a governed Guardian scan against repositories available to the backend connector.</p></div></div>
        <Button size="sm" variant="outline" disabled={busy} onClick={() => void runRepositoryScan()} leftIcon={<ScanSearch className="h-3.5 w-3.5" />}>{busy ? 'Scanning…' : 'Scan connected repositories'}</Button>
      </div>
      {outcome && <div role="status" aria-live="polite" className="rounded-lg border border-white/10 bg-black/20 p-3">
        <div className="flex flex-wrap items-center gap-2"><Badge variant={outcome.lifecycle === 'completed' && outcome.verification === 'verified' ? 'success' : outcome.lifecycle === 'failed' ? 'danger' : 'warning'}>{outcome.lifecycle.toUpperCase()}</Badge><span className="text-[10px] font-mono text-slate-500">{outcome.verification === 'verified' ? 'AUTHORITATIVE RESULT VERIFIED' : outcome.verification === 'pending' ? 'VERIFICATION PENDING' : 'NOT VERIFIED'}</span></div>
        <p className="mt-1 break-words text-xs text-slate-300">{outcome.message}</p>
        {outcome.transactionId && <p className="mt-1 break-all text-[10px] font-mono text-slate-500">Transaction · {outcome.transactionId}</p>}
        <p className="mt-1 text-[10px] text-slate-500">Detailed findings remain in the Guardian security workspace. This action does not change repository contents.</p>
      </div>}
    </Card>
  );
}

export default GitHubOperationsPanel;
