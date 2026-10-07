import { displayValue } from '../../utils/displayValue';
import { useCallback, useEffect, useState } from 'react';
import { api } from '../../lib/apiClient';
import { runGovernedCommand, type CommandRunResult } from '../../lib/controlPlaneCommands';

function capabilityNames(payload: any): string[] {
  const caps = payload?.capabilities;
  if (!caps || typeof caps !== 'object') return [];
  return Object.keys(caps).sort();
}

export function DirectorControlDesk() {
  const [capabilities, setCapabilities] = useState<any>({});
  const [selectedCapability, setSelectedCapability] = useState('');
  const [result, setResult] = useState<CommandRunResult | null>(null);
  const [busy, setBusy] = useState(false);

  const refreshCapabilities = useCallback(async () => {
    try {
      const data = await api.getDirectorCapabilities();
      setCapabilities(data ?? {});
      const names = capabilityNames(data);
      setSelectedCapability((current) => current && names.includes(current) ? current : (names[0] ?? ''));
    } catch {
      setCapabilities({});
    }
  }, []);

  useEffect(() => { void refreshCapabilities(); }, [refreshCapabilities]);

  const run = async (commandId: string, params: Record<string, unknown> = {}) => {
    setBusy(true);
    setResult(null);
    try {
      const next = await runGovernedCommand(commandId, params);
      setResult(next);
      if (next.ok && (commandId === 'director.capability.toggle' || commandId === 'director.observe' || commandId === 'director.start' || commandId === 'director.stop')) {
        void refreshCapabilities();
      }
    } catch (error) {
      setResult({ ok: false, message: error instanceof Error ? error.message : 'Command failed before dispatch', lifecycle: 'failed', commandId, verification: 'not_supported' });
    } finally {
      setBusy(false);
    }
  };

  const names = capabilityNames(capabilities);
  const selected = selectedCapability ? capabilities?.capabilities?.[selectedCapability] : null;

  return (
    <section className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold">Director Control Desk</h2>
          <p className="text-xs text-slate-400">All Director mutations dispatch through KCPG governance and reconcile against a durable command transaction.</p>
        </div>
        <span className="rounded-full border border-slate-700 px-2 py-1 text-[10px] font-mono text-slate-400">GOVERNED MUTATION PATH</span>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
        <button disabled={busy} onClick={() => void run('director.observe')} className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs hover:bg-slate-800 disabled:opacity-50">Observe</button>
        <button disabled={busy} onClick={() => void run('director.plan')} className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs hover:bg-slate-800 disabled:opacity-50">Plan</button>
        <button disabled={busy} onClick={() => void run('director.start')} className="rounded-lg border border-emerald-800 bg-emerald-950/40 px-3 py-2 text-xs hover:bg-emerald-900/40 disabled:opacity-50">Start</button>
        <button disabled={busy} onClick={() => void run('director.stop')} className="rounded-lg border border-rose-800 bg-rose-950/40 px-3 py-2 text-xs hover:bg-rose-900/40 disabled:opacity-50">Stop</button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto_auto] gap-2 items-end">
        <label className="space-y-1">
          <span className="block text-[10px] uppercase tracking-wider text-slate-500">Capability</span>
          <select value={selectedCapability} onChange={(e) => setSelectedCapability(e.target.value)} className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-200">
            {names.map((name) => <option key={name} value={name}>{name}</option>)}
          </select>
        </label>
        <button disabled={busy || !selectedCapability} onClick={() => void run('director.capability.toggle', { capability: selectedCapability })} className="rounded-lg border border-amber-800 bg-amber-950/30 px-3 py-2 text-xs hover:bg-amber-900/30 disabled:opacity-50">Toggle capability</button>
        <button disabled={busy || !selectedCapability} onClick={() => void run('director.learning.reset', { capability: selectedCapability })} className="rounded-lg border border-amber-800 bg-amber-950/30 px-3 py-2 text-xs hover:bg-amber-900/30 disabled:opacity-50">Reset learning</button>
      </div>

      {selected && (
        <div className="rounded-lg border border-slate-800 bg-slate-900/50 p-3 text-xs">
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-slate-400">
            <span>enabled: <b className="text-slate-200">{String(selected.enabled)}</b></span>
            <span>risk: <b className="text-slate-200">{String(selected.risk ?? 'unknown')}</b></span>
            <span>authority: <b className="text-slate-200">{displayValue(selected.authority, 'UNKNOWN')}</b></span>
          </div>
        </div>
      )}

      {result && (
        <div className={`rounded-lg border p-3 text-xs ${result.ok ? 'border-emerald-800 bg-emerald-950/20' : 'border-rose-800 bg-rose-950/20'}`}>
          <div className="flex flex-wrap gap-3 font-mono">
            <span>{result.ok ? 'VERIFIED' : result.lifecycle.toUpperCase()}</span>
            <span>{result.commandId}</span>
            {result.transactionId && <span>tx={result.transactionId}</span>}
            {result.correlationId && <span>corr={result.correlationId}</span>}
          </div>
          <div className="mt-1 text-slate-300">{result.message}</div>
        </div>
      )}
    </section>
  );
}
