import { useCallback, useEffect, useMemo, useState } from 'react';
import { Activity, CheckCircle2, Clock3, RefreshCw, ShieldAlert, ShieldCheck, XCircle, Zap, FileSearch } from 'lucide-react';
import { api } from '../../lib/apiClient';
import { approveGovernedTransaction } from '../../lib/controlPlaneCommands';
import { normalizeGovernedActionTransaction, type GovernedActionTransaction } from '../../lib/kcpgDomainContracts';
import { useStore } from '../../store/useStore';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { cn } from '../../lib/utils';

function tone(phase: string): 'success' | 'warning' | 'error' | 'cyan' | 'default' {
  if (['completed', 'succeeded'].includes(phase)) return 'success';
  if (['failed', 'cancelled', 'reconciliation_required'].includes(phase)) return 'error';
  if (['approval_required', 'uncertain', 'verifying', 'processing', 'executing'].includes(phase)) return 'warning';
  return 'cyan';
}

function label(phase: string) { return phase.replaceAll('_', ' ').toUpperCase(); }

export function GovernedActionDesk() {
  const workspaceId = useStore((s) => s.workspaceId);
  const role = useStore((s) => s.operatorRole);
  const [rows, setRows] = useState<GovernedActionTransaction[]>([]);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<GovernedActionTransaction | null>(null);
  const [evidence, setEvidence] = useState<Record<string, unknown> | null>(null);
  const [evidenceLoading, setEvidenceLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (!workspaceId) return;
    setLoading(true); setError(null);
    try {
      const raw = await api.getRecentCommandTransactions(24) as unknown;
      const items = Array.isArray(raw) ? raw : (raw && typeof raw === 'object' && Array.isArray((raw as { transactions?: unknown[] }).transactions) ? (raw as { transactions: unknown[] }).transactions : []);
      setRows(items.map(normalizeGovernedActionTransaction).filter((v): v is GovernedActionTransaction => Boolean(v)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Governed action telemetry unavailable');
      setRows([]);
    } finally { setLoading(false); }
  }, [workspaceId]);

  useEffect(() => { void refresh(); const id = window.setInterval(() => void refresh(), 8000); return () => window.clearInterval(id); }, [refresh]);

  const pendingApprovals = useMemo(() => rows.filter((r) => r.verification?.actionStatus === 'approval_required' || r.phase === 'verifying' && r.verification?.actionStatus === 'approval_required'), [rows]);
  const recent = useMemo(() => rows.slice(0, 12), [rows]);
  const canApprove = role === 'owner' || role === 'admin';

  async function inspect(row: GovernedActionTransaction) {
    setSelected(row);
    setEvidence(null);
    setEvidenceLoading(true);
    setError(null);
    try {
      const raw = await api.getCommandTransactionEvidence(row.commandId, row.transactionId, 20) as Record<string, unknown>;
      setEvidence(raw);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Execution evidence unavailable');
    } finally { setEvidenceLoading(false); }
  }

  async function approve(row: GovernedActionTransaction) {
    if (!workspaceId || !canApprove) return;
    setBusy(row.transactionId); setError(null);
    try {
      const result = await approveGovernedTransaction(row.commandId, row.transactionId);
      if (!result.ok) throw new Error(result.message);
      await refresh();
    } catch (err) { setError(err instanceof Error ? err.message : 'Approval failed'); }
    finally { setBusy(null); }
  }

  return <section className="mc-panel">
    <div className="mc-panel-head">
      <div><span className="mc-label">GOVERNED ACTION DESK</span><h2>Operator execution lifecycle</h2><p className="mc-panel-subtitle">Every consequential mutation is visible here before, during, and after execution.</p></div>
      <div className="flex items-center gap-2"><Badge variant={pendingApprovals.length ? 'warning' : 'success'}>{pendingApprovals.length} approval{pendingApprovals.length === 1 ? '' : 's'}</Badge><button type="button" onClick={() => void refresh()} disabled={loading} className="rounded-lg p-1.5 text-slate-500 hover:bg-white/5 hover:text-white" aria-label="Refresh governed actions"><RefreshCw className={cn('h-4 w-4', loading && 'animate-spin')} /></button></div>
    </div>
    {error && <div className="mb-3 rounded-xl border border-amber-400/20 bg-amber-400/5 p-3 text-xs text-amber-200">{error}</div>}
    {pendingApprovals.length > 0 && <div className="mb-3 grid gap-2">
      {pendingApprovals.slice(0, 4).map((row) => <div key={row.transactionId} className="flex flex-col gap-3 rounded-xl border border-amber-400/20 bg-amber-400/[.04] p-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0"><div className="flex items-center gap-2"><ShieldAlert className="h-4 w-4 shrink-0 text-amber-300" /><span className="truncate font-mono text-xs text-amber-100">{row.commandId}</span><Badge variant="warning" size="sm">{String(row.risk ?? 'high')}</Badge></div><p className="mt-1 truncate text-[11px] text-slate-500">tx {row.transactionId} · action {row.verification?.actionIntentId ?? 'bound'}</p></div>
        <Button size="sm" variant="cyber" disabled={!canApprove || busy === row.transactionId} onClick={() => void approve(row)}>{busy === row.transactionId ? 'Approving…' : canApprove ? 'Approve' : 'Owner/Admin required'}</Button>
      </div>)}
    </div>}
    <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">
      {recent.map((row) => <div key={row.transactionId} className="rounded-xl border border-white/5 bg-black/20 p-3">
        <div className="flex items-start justify-between gap-2"><div className="min-w-0"><div className="flex items-center gap-2"><p className="truncate font-mono text-[10px] font-semibold text-cyan-200">{row.commandId}</p><Badge variant={row.verification?.actionIntentId ? 'cyan' : 'default'} size="sm">{row.verification?.actionIntentId ? 'ACTION KERNEL' : 'KCPG CONTROL'}</Badge></div><p className="mt-1 truncate font-mono text-[9px] text-slate-600">{row.transactionId}</p></div><Badge variant={tone(row.phase)} size="sm">{label(row.phase)}</Badge></div>
        <div className="mt-3 grid grid-cols-2 gap-2 text-[10px]"><span className="text-slate-600">RISK <b className="ml-1 text-slate-400">{String(row.risk ?? '—').toUpperCase()}</b></span><span className="text-right text-slate-600">ACTION <b className="ml-1 text-slate-400">{String(row.verification?.actionStatus ?? '—').toUpperCase()}</b></span></div>
        <div className="mt-3 space-y-1 text-[9px] text-slate-600"><div className="flex items-center gap-2"><Activity className="h-3 w-3" />{row.correlationId ? `corr ${row.correlationId.slice(0, 16)}` : 'correlation pending'}</div><div className="flex flex-wrap gap-x-3 gap-y-1 font-mono"><span>OUTCOME {String(row.verification?.outcome ?? '—').toUpperCase()}</span><span>EVIDENCE {row.verification?.evidence?.length ?? 0}</span>{row.verification?.actionIntentId && <span>INTENT {row.verification.actionIntentId.slice(0, 16)}</span>}</div></div>
        <button type="button" onClick={() => void inspect(row)} className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/10 px-2 py-1 font-mono text-[9px] tracking-[.08em] text-cyan-300 hover:bg-cyan-400/5" aria-label={`Inspect evidence for ${row.transactionId}`}><FileSearch className="h-3 w-3" />INSPECT EVIDENCE</button>
      </div>)}
      {!recent.length && <div className="col-span-full rounded-xl border border-dashed border-white/10 p-5 text-center text-xs text-slate-600"><CheckCircle2 className="mx-auto mb-2 h-5 w-5 text-emerald-400/60" />No governed transactions observed in the current workspace.</div>}
    </div>
    {selected && <div className="mt-4 rounded-xl border border-cyan-400/10 bg-cyan-400/[.025] p-4">
      <div className="flex items-center justify-between gap-3"><div><span className="mc-label">EXECUTION EVIDENCE</span><h3 className="mt-1 text-sm font-semibold text-slate-200">{selected.commandId}</h3><p className="mt-1 font-mono text-[9px] text-slate-600">tx {selected.transactionId} · intent {selected.verification?.actionIntentId || 'not bound'}</p></div><button type="button" onClick={() => { setSelected(null); setEvidence(null); }} className="text-[10px] text-slate-500 hover:text-white">CLOSE</button></div>
      {evidenceLoading ? <div className="mt-4 text-xs text-slate-500">Loading authoritative execution evidence…</div> : evidence ? <EvidenceView evidence={evidence} /> : <div className="mt-4 text-xs text-slate-500">No evidence payload returned.</div>}
    </div>}

    <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
      <Signal icon={ShieldCheck} label="AUTHORITY" value="KCPG" />
      <Signal icon={Zap} label="EXECUTION" value="ACTION KERNEL" />
      <Signal icon={Clock3} label="VERIFICATION" value="EVIDENCE-BOUND" />
    </div>
  </section>;
}

function EvidenceView({ evidence }: { evidence: Record<string, unknown> }) {
  const intent = (evidence.evidence as Record<string, unknown> | undefined)?.intent as Record<string, unknown> | undefined;
  const execution = (evidence.evidence as Record<string, unknown> | undefined)?.execution as Record<string, unknown> | undefined;
  const output = intent?.output as Record<string, unknown> | undefined;
  const rows = [
    ['EVIDENCE STATE', String(evidence.evidenceState || evidence.evidence_state || 'unknown')],
    ['ACTION STATUS', String(intent?.status || '—')],
    ['EXECUTION ID', String(execution?.execution_id || intent?.execution_id || '—')],
    ['EXECUTION STATUS', String(execution?.status || '—')],
    ['PROVIDER', String(execution?.provider || '—')],
    ['PROVIDER OBJECT', String(execution?.provider_object_id || intent?.provider_object_id || '—')],
    ['ATTEMPTS', String(execution?.attempt ?? intent?.attempts ?? '—')],
    ['ERROR', String(execution?.error || intent?.error || '—')],
  ];
  return <div className="mt-4 grid gap-2 sm:grid-cols-2">{rows.map(([key, value]) => <div key={key} className="rounded-lg border border-white/5 bg-black/20 px-3 py-2"><div className="font-mono text-[8px] tracking-[.12em] text-slate-600">{key}</div><div className="mt-1 break-all font-mono text-[10px] text-slate-300">{value}</div></div>)}{output && <div className="sm:col-span-2 rounded-lg border border-white/5 bg-black/20 px-3 py-2"><div className="font-mono text-[8px] tracking-[.12em] text-slate-600">OUTPUT</div><pre className="mt-1 max-h-40 overflow-auto whitespace-pre-wrap break-words font-mono text-[9px] text-slate-400">{JSON.stringify(output, null, 2)}</pre></div>}</div>;
}

function Signal({ icon: Icon, label, value }: { icon: typeof Activity; label: string; value: string }) {
  return <div className="flex items-center justify-between rounded-xl border border-white/5 bg-white/[.015] px-3 py-2"><span className="flex items-center gap-2 font-mono text-[9px] tracking-[.12em] text-slate-600"><Icon className="h-3.5 w-3.5" />{label}</span><span className="font-mono text-[9px] font-bold text-cyan-300">{value}</span></div>;
}
