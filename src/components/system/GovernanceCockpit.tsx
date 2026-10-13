import { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, FileCheck2, GitBranch, LockKeyhole, RefreshCw, ShieldAlert, ShieldCheck, Target, Workflow, XCircle } from 'lucide-react';
import { api } from '../../lib/apiClient';
import { normalizeGovernedActionTransaction, type GovernedActionTransaction } from '../../lib/kcpgDomainContracts';
import { useStore } from '../../store/useStore';
import { cn } from '../../lib/utils';
import { Badge } from '../ui/Badge';

type GateState = 'READY' | 'REQUIRED' | 'BLOCKED' | 'UNKNOWN';

function Gate({ icon: Icon, label, state, detail }: { icon: typeof ShieldCheck; label: string; state: GateState; detail: string }) {
  const tone = state === 'READY' ? 'ready' : state === 'BLOCKED' ? 'blocked' : state === 'REQUIRED' ? 'required' : 'unknown';
  return <div className={cn('gc-gate', tone)}>
    <div className="gc-gate-icon"><Icon /></div>
    <div className="min-w-0"><span>{label}</span><b>{state}</b><small>{detail}</small></div>
  </div>;
}

export function GovernanceCockpit() {
  const authority = useStore(s => s.authorityState);
  const workspaceId = useStore(s => s.workspaceId);
  const live = useStore(s => s.isUsingLiveBackendData);
  const [latest, setLatest] = useState<GovernedActionTransaction | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!workspaceId) return;
    setLoading(true); setError(null);
    try {
      const raw = await api.getRecentCommandTransactions(1) as unknown;
      const values = Array.isArray(raw) ? raw : raw && typeof raw === 'object' && Array.isArray((raw as { transactions?: unknown[] }).transactions) ? (raw as { transactions: unknown[] }).transactions : [];
      setLatest(normalizeGovernedActionTransaction(values[0]));
    } catch (e) {
      setLatest(null);
      setError(e instanceof Error ? e.message : 'Governance telemetry unavailable');
    } finally { setLoading(false); }
  }, [workspaceId]);

  useEffect(() => { void refresh(); const id = window.setInterval(() => void refresh(), 10000); return () => window.clearInterval(id); }, [refresh]);

  const risk = String(latest?.risk ?? '').toLowerCase();
  const actionStatus = String(latest?.verification?.actionStatus ?? '').toLowerCase();
  const evidenceCount = latest?.verification?.evidence?.length ?? 0;
  const approvalRequired = actionStatus === 'approval_required' || latest?.phase === 'verifying' && actionStatus === 'approval_required';
  const blocked = !authority.authorized || authority.rest !== 'healthy';
  const executionReady = Boolean(latest?.verification?.actionIntentId) && !['failed', 'cancelled', 'uncertain', 'reconciliation_required'].includes(actionStatus);
  const policyState: GateState = blocked ? 'BLOCKED' : !live ? 'UNKNOWN' : risk === 'dangerous' ? 'REQUIRED' : 'READY';
  const approvalState: GateState = blocked ? 'BLOCKED' : approvalRequired ? 'REQUIRED' : 'READY';
  const executionState: GateState = blocked ? 'BLOCKED' : latest ? (executionReady ? 'READY' : 'BLOCKED') : 'UNKNOWN';
  const evidenceState: GateState = !latest ? 'UNKNOWN' : evidenceCount > 0 ? 'READY' : 'REQUIRED';
  const posture = useMemo(() => {
    if (blocked) return { label: 'ACTUATION BLOCKED', detail: 'Authority or KCPG transport is not currently valid.' };
    if (approvalRequired) return { label: 'HUMAN GATE ACTIVE', detail: 'The latest governed transaction requires an authorized approval.' };
    if (latest?.phase === 'completed' && evidenceCount > 0) return { label: 'VERIFICATION EVIDENCE OBSERVED', detail: 'The latest transaction reports completion and explicit verification evidence.' };
    if (latest?.phase === 'completed' || actionStatus === 'succeeded') return { label: 'OUTCOME UNRESOLVED', detail: 'The lifecycle reports completion, but explicit verification evidence is missing.' };
    if (latest) return { label: 'GOVERNED EXECUTION', detail: 'A governed transaction is present; inspect evidence before treating outcome as final.' };
    return { label: 'READY / NO ACTIVE TRANSACTION', detail: 'No recent governed transaction was reported for this workspace.' };
  }, [blocked, approvalRequired, latest, actionStatus]);

  return <section className="gc-cockpit" aria-label="Governance cockpit">
    <div className="gc-head">
      <div><span className="mc-label">05 / GOVERNANCE COCKPIT</span><h2>Why can KDO act?</h2><p>Authority, policy, approval, execution and evidence remain separate gates. Green is never inferred from UI state alone.</p></div>
      <div className="gc-posture"><span className={blocked ? 'bad' : approvalRequired ? 'warn' : 'ok'} /><div><b>{posture.label}</b><small>{posture.detail}</small></div><button type="button" onClick={() => void refresh()} disabled={loading} aria-label="Refresh governance cockpit"><RefreshCw className={cn('h-4 w-4', loading && 'animate-spin')} /></button></div>
    </div>

    <div className="gc-gates">
      <Gate icon={ShieldCheck} label="AUTHORITY" state={authority.authorized ? 'READY' : 'BLOCKED'} detail={`${authority.commandAuthority} · ${workspaceId || 'workspace unknown'}`} />
      <Gate icon={LockKeyhole} label="POLICY" state={policyState} detail={risk ? `latest risk = ${risk.toUpperCase()}` : live ? 'no risk decision reported' : 'authoritative backend required'} />
      <Gate icon={ShieldAlert} label="APPROVAL" state={approvalState} detail={approvalRequired ? 'human approval is required' : 'no approval gate reported'} />
      <Gate icon={Workflow} label="EXECUTION" state={executionState} detail={latest ? `${latest.phase.toUpperCase()} · ${latest.commandId}` : 'no governed transaction observed'} />
      <Gate icon={FileCheck2} label="EVIDENCE" state={evidenceState} detail={latest ? `${evidenceCount} evidence item${evidenceCount === 1 ? '' : 's'} reported` : 'no transaction evidence'} />
    </div>

    <div className="gc-chain" aria-label="Governance chain">
      {([
        ['OBJECTIVE', 'intent', Target],
        ['POLICY', policyState.toLowerCase(), LockKeyhole],
        ['APPROVAL', approvalRequired ? 'human gate' : 'not required', ShieldCheck],
        ['ACTION KERNEL', latest?.verification?.actionIntentId ? 'bound' : 'not bound', GitBranch],
        ['PROOF', evidenceCount ? `${evidenceCount} observed` : 'awaiting', FileCheck2],
      ] as Array<[string, string, typeof Target]>).map(([label, value, Icon], index) => <div className="gc-chain-step" key={String(label)}><div className="gc-chain-icon"><Icon /></div><span>{label}</span><b>{String(value).toUpperCase()}</b>{index < 4 && <i>→</i>}</div>)}
    </div>

    {error && <div className="gc-error"><XCircle className="h-4 w-4" /><span>{error}</span></div>}
    {!latest && !error && <div className="gc-empty"><CheckCircle2 className="h-4 w-4" /><span>No governed transaction observed. The cockpit deliberately does not invent a decision, policy result, or execution outcome.</span></div>}
  </section>;
}
