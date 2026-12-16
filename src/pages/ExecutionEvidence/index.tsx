import { useState } from 'react';
import { ArrowRight, CheckCircle2, Clock3, GitBranch, KeyRound, Search, ShieldCheck } from 'lucide-react';
import { PageContainer } from '../../components/layout/PageContainer';
import { api } from '../../lib/apiClient';
import { OperatorStatePanel, OperatorStatus, type OperatorStateTone } from '../../components/ui/OperatorState';
import { StructuredRecord } from '../../components/ui/StructuredRecord';
import { describeFieldValue } from '../../lib/activityLanguage';

function v(value: unknown) {
  return value === null || value === undefined || value === '' ? 'Not supplied' : String(value);
}

function statusTone(value: unknown): OperatorStateTone {
  const status = String(value ?? '').toLowerCase();
  if (['completed', 'succeeded', 'verified', 'confirmed', 'approved', 'complete', 'ready', 'ok', 'success', 'delivered'].includes(status)) return 'live';
  if (['pending', 'processing', 'in_progress', 'uncertain', 'partial', 'awaiting'].includes(status)) return 'degraded';
  if (['failed', 'rejected', 'blocked', 'error', 'cancelled'].includes(status)) return 'blocked';
  return 'unknown';
}

function evidenceItems(row: any): unknown[] {
  for (const key of ['evidence', 'evidence_refs', 'receipts', 'verification_records', 'events']) {
    const value = row?.[key];
    if (Array.isArray(value)) return value;
    if (typeof value === 'string' && value.trim()) return [value];
  }
  return [];
}

function Cell({ label, value }: { label: string; value: unknown }) {
  const key = label.toLowerCase();
  const isReference = typeof value === 'string' && (value.length > 28 || /(?:^|_)id$/.test(key));
  const humanValue = /status|outcome|verification|state/.test(key) ? describeFieldValue(key, value) : isReference ? 'Reference recorded' : v(value);
  return <div className="rounded-xl border border-white/[.06] bg-black/15 p-3"><div className="text-[9px] font-mono uppercase tracking-[.15em] text-slate-600">{label}</div><div className="mt-1 break-all text-xs text-slate-200">{humanValue}</div>{isReference && <details className="mt-1"><summary className="cursor-pointer text-[9px] text-slate-500">Technical reference</summary><code className="block break-all text-[9px] text-slate-400">{String(value)}</code></details>}</div>;
}

function StatusCell({ label, value }: { label: string; value: unknown }) {
  return <div className="rounded-xl border border-white/[.06] bg-black/15 p-3"><div className="text-[9px] font-mono uppercase tracking-[.15em] text-slate-600">{label}</div><div className="mt-2"><OperatorStatus state={statusTone(value)} label={describeFieldValue('status', value)} /></div></div>;
}

function EvidenceList({ items, label }: { items: unknown[]; label: string }) {
  if (!items.length) return null;
  return <div className="mt-4 rounded-xl border border-white/5 bg-black/20 p-3"><div className="font-mono text-[8px] tracking-[.12em] text-slate-600">{label} · {items.length}</div><ul className="mt-2 space-y-1.5">{items.slice(0, 8).map((item, index) => <li key={index} className="rounded-lg border border-white/5 bg-black/20 px-2 py-1.5 text-[9px] text-slate-400">{typeof item === 'string' ? <><span>Evidence reference recorded</span><details className="mt-1"><summary className="cursor-pointer">Technical reference</summary><code className="block break-all">{item}</code></details></> : <StructuredRecord value={item}/>}</li>)}</ul></div>;
}

export function ExecutionEvidencePage() {
  const [intentId, setIntentId] = useState('');
  const [decisionId, setDecisionId] = useState('');
  const [intent, setIntent] = useState<any>(null);
  const [decision, setDecision] = useState<any>(null);
  const [intentResponse, setIntentResponse] = useState<any>(null);
  const [decisionResponse, setDecisionResponse] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [inspectedAt, setInspectedAt] = useState<string | null>(null);

  async function inspect() {
    setLoading(true);
    setError(null);
    setIntent(null);
    setDecision(null);
    setIntentResponse(null);
    setDecisionResponse(null);
    setInspectedAt(null);
    try {
      const jobs = [] as { kind: 'intent' | 'decision'; promise: Promise<any> }[];
      if (intentId.trim()) jobs.push({ kind: 'intent', promise: api.getActionIntentExecutionEvidence(intentId.trim()) });
      if (decisionId.trim()) jobs.push({ kind: 'decision', promise: api.getDecisionExecutionEvidence(decisionId.trim()) });
      if (!jobs.length) throw new Error('Enter an ActionIntent ID or Decision ID.');
      const results = await Promise.allSettled(jobs.map((job) => job.promise));
      const failures: string[] = [];
      let observed = false;
      results.forEach((result, index) => {
        const job = jobs[index];
        if (result.status === 'rejected') {
          failures.push(`${job.kind === 'intent' ? 'ActionIntent' : 'Decision'} lookup failed: ${result.reason instanceof Error ? result.reason.message : 'Unknown request error.'}`);
          return;
        }
        observed = true;
        if (job.kind === 'intent') {
          setIntentResponse(result.value);
          if (result.value?.intent) setIntent(result.value);
          else failures.push('ActionIntent endpoint responded, but the response did not expose the expected intent object. Review the structured response below.');
        } else {
          setDecisionResponse(result.value);
          if (result.value?.decision) setDecision(result.value);
          else failures.push('Decision endpoint responded, but the response did not expose the expected decision object. Inspect the raw response below.');
        }
      });
      if (observed) setInspectedAt(new Date().toISOString());
      if (failures.length) setError(failures.join(' '));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Evidence lookup failed.');
    } finally {
      setLoading(false);
    }
  }

  const intentEvidence = intent ? evidenceItems(intent) : [];
  const decisionEvidence = decision ? evidenceItems(decision) : [];
  const hasResult = Boolean(intent || decision);
  const partial = Boolean(error && (intentResponse !== null || decisionResponse !== null));

  return <PageContainer><div className="space-y-5">
    <header className="rounded-[2rem] border border-violet-300/15 bg-violet-300/[.025] p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[.22em] text-violet-300"><GitBranch className="h-4 w-4"/> KDO / EXECUTION / EVIDENCE</div>
          <h1 className="mt-2 text-3xl font-semibold text-white sm:text-4xl">Receipt Propagation</h1>
          <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-400">Trace authoritative evidence without collapsing intent, provider receipt, verification and business outcome into one status.</p>
        </div>
        <OperatorStatus state={loading ? 'unknown' : error ? (hasResult ? 'degraded' : 'blocked') : hasResult ? 'live' : 'unknown'} label={loading ? 'INSPECTING' : error ? (hasResult ? 'PARTIAL' : 'UNAVAILABLE') : hasResult ? 'OBSERVED' : 'UNKNOWN'} />
      </div>
    </header>

    <section className="rounded-3xl border border-white/[.08] bg-white/[.02] p-4 sm:p-5">
      <div className="grid gap-3 md:grid-cols-[1fr_1fr_auto]">
        <label className="text-xs text-slate-500">ActionIntent ID<input value={intentId} onChange={(event) => setIntentId(event.target.value)} placeholder="intent…" className="mt-2 h-11 w-full rounded-xl border border-white/10 bg-black/20 px-3 text-sm text-white outline-none focus:border-cyan-300/30"/></label>
        <label className="text-xs text-slate-500">Decision ID<input value={decisionId} onChange={(event) => setDecisionId(event.target.value)} placeholder="decision…" className="mt-2 h-11 w-full rounded-xl border border-white/10 bg-black/20 px-3 text-sm text-white outline-none focus:border-cyan-300/30"/></label>
        <button onClick={() => void inspect()} disabled={loading} className="h-11 self-end rounded-xl border border-cyan-300/20 bg-cyan-300/[.07] px-4 text-xs font-medium text-cyan-100 disabled:opacity-50"><Search className="mr-2 inline h-3.5 w-3.5"/>{loading ? 'Inspecting…' : 'Inspect evidence'}</button>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[9px] font-mono uppercase tracking-wider text-slate-600">
        <span>Intent</span><ArrowRight className="h-3 w-3"/><span>Execution ledger</span><ArrowRight className="h-3 w-3"/><span>Receipt / outcome</span><ArrowRight className="h-3 w-3"/><span>Verification</span>
        {inspectedAt && <span className="ml-auto normal-case tracking-normal text-slate-500"><Clock3 className="mr-1 inline h-3 w-3"/>Last inspected {new Date(inspectedAt).toLocaleString()}</span>}
      </div>
      {error && <OperatorStatePanel className="mt-3" state={partial ? 'degraded' : 'blocked'} title={partial ? 'Evidence chain is incomplete.' : 'Evidence lookup failed.'} detail={error} />}
    </section>

    {hasResult && <section className="grid gap-4 xl:grid-cols-2">
      {intent && <article className="rounded-3xl border border-emerald-300/15 bg-emerald-300/[.02] p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[.18em] text-emerald-300"><CheckCircle2 className="h-4 w-4"/> ActionIntent evidence</div>
          <OperatorStatus state={statusTone(intent.intent?.status)} label={describeFieldValue('status', intent.intent?.status)} />
        </div>
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          <Cell label="Intent" value={intent.intent?.intent_id ?? intent.intent?.id}/>
          <Cell label="Action" value={intent.intent?.action}/>
          <StatusCell label="Intent status" value={intent.intent?.status}/>
          <Cell label="Execution" value={intent.execution?.execution_id}/>
          <Cell label="Provider" value={intent.execution?.provider}/>
          <StatusCell label="Outcome" value={intent.execution?.outcome}/>
          <Cell label="Receipt" value={intent.receipt?.receipt_id ?? intent.execution?.receipt_id}/>
          <StatusCell label="Verification" value={intent.verification?.status ?? intent.execution?.verification_status}/>
        </div>
        <EvidenceList items={intentEvidence} label="OBSERVED EVIDENCE / RECEIPTS"/>
        <div className="mt-4 rounded-xl border border-white/[.06] bg-black/15 p-3 text-[10px] leading-5 text-slate-500">The backend evidence endpoint is observational only. Approval, execution, retry and reconciliation authority remain outside this surface.</div>
      </article>}

      {decision && <article className="rounded-3xl border border-cyan-300/15 bg-cyan-300/[.02] p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[.18em] text-cyan-300"><ShieldCheck className="h-4 w-4"/> Decision → execution evidence</div>
          <OperatorStatus state={statusTone(decision.evidence_state)} label={describeFieldValue('status', decision.evidence_state)} />
        </div>
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          <Cell label="Decision" value={decision.decision?.decision_id ?? decision.decision?.id}/>
          <StatusCell label="Approved" value={decision.decision?.approved === true ? 'approved' : decision.decision?.approved === false ? 'rejected' : undefined}/>
          <Cell label="Risk" value={decision.decision?.risk_level}/>
          <Cell label="Actions" value={decision.action_count}/>
          <StatusCell label="Evidence state" value={decision.evidence_state}/>
          <Cell label="Workspace" value={decision.decision?.workspace_id}/>
        </div>
        <EvidenceList items={decisionEvidence} label="OBSERVED DECISION EVIDENCE"/>
        <div className="mt-4 rounded-xl border border-white/[.06] bg-black/15 p-3 text-[10px] leading-5 text-slate-500">The backend evidence endpoint is observational only. Approval, execution, retry and reconciliation authority remain outside this surface.</div>
      </article>}
    </section>}

    {(intentResponse !== null || decisionResponse !== null) && <section className="space-y-3">
      <header><h2 className="text-sm font-semibold text-slate-200">Structured backend evidence</h2><p className="mt-1 text-xs leading-5 text-slate-500">Response fields are organized into readable cards. Sensitive values remain subject to backend redaction; raw response inspection is opt-in.</p></header>
      <div className="grid gap-3 xl:grid-cols-2">
        {intentResponse !== null && <article className="rounded-2xl border border-emerald-300/10 bg-emerald-300/[.02] p-4"><h3 className="mb-3 text-xs font-semibold text-emerald-200">ActionIntent response</h3><StructuredRecord value={intentResponse}/><details className="mt-3"><summary className="cursor-pointer text-[10px] text-slate-500">Inspect raw response</summary><pre className="mt-2 max-h-72 overflow-auto rounded-xl border border-white/5 bg-black/30 p-3 text-[10px] leading-5 text-slate-400">{JSON.stringify(intentResponse, null, 2)}</pre></details></article>}
        {decisionResponse !== null && <article className="rounded-2xl border border-cyan-300/10 bg-cyan-300/[.02] p-4"><h3 className="mb-3 text-xs font-semibold text-cyan-200">Decision response</h3><StructuredRecord value={decisionResponse}/><details className="mt-3"><summary className="cursor-pointer text-[10px] text-slate-500">Inspect raw response</summary><pre className="mt-2 max-h-72 overflow-auto rounded-xl border border-white/5 bg-black/30 p-3 text-[10px] leading-5 text-slate-400">{JSON.stringify(decisionResponse, null, 2)}</pre></details></article>}
      </div>
    </section>}

    {!hasResult && !error && intentResponse === null && decisionResponse === null && <OperatorStatePanel state="unknown" icon={KeyRound} title="Enter an authoritative identifier to inspect its evidence chain." detail="Intent, execution, receipt, verification and business outcome remain separate evidence stages." />}
  </div></PageContainer>;
}
