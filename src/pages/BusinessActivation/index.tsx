import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BrainCircuit,
  Check,
  CheckCircle2,
  ChevronRight,
  CircleDot,
  Database,
  Fingerprint,
  Gauge,
  Layers3,
  LockKeyhole,
  Play,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  UsersRound,
  Zap,
} from 'lucide-react';
import { api, ApiError } from '../../lib/apiClient';
import { LiveStatusDot } from '../../components/ui/LiveStatusDot';
import { CanonicalReadModelError } from '../../components/diagnostics/CanonicalReadModelError';
import { runGovernedCommand } from '../../lib/controlPlaneCommands';
import { useStore } from '../../store/useStore';
import { StructuredRecord } from '../../components/ui/StructuredRecord';

const stages = ['understanding', 'planning', 'provisioning', 'readiness', 'activation'] as const;
type Stage = typeof stages[number];
type CheckItem = { key: string; state: string; detail: string; required: boolean };
type ActivationState = {
  workspace_id?: string;
  plan_id?: string | null;
  activation_ready?: boolean;
  readiness_contract_available?: boolean;
  status?: string;
  blockers?: string[];
  checks?: CheckItem[];
  activation?: { activation_id?: string; status?: string } | null;
};

const stageMeta: Record<Stage, { label: string; kicker: string; icon: typeof Activity }> = {
  understanding: { label: 'Understand', kicker: 'Business intelligence', icon: BrainCircuit },
  planning: { label: 'Plan', kicker: 'Operating model', icon: Layers3 },
  provisioning: { label: 'Provision', kicker: 'Workspace state', icon: Database },
  readiness: { label: 'Readiness', kicker: 'Evidence gate', icon: ShieldCheck },
  activation: { label: 'Activate', kicker: 'Bounded runtime', icon: Zap },
};

function stageState(stage: Stage, current: Stage, plan: any, readiness: ActivationState | null) {
  const order = stages.indexOf(stage), currentOrder = stages.indexOf(current);
  if (stage === 'activation' && readiness?.activation?.status === 'active') return 'complete';
  if (stage === 'provisioning' && plan?.provisioned) return 'complete';
  if (stage === 'planning' && plan) return 'complete';
  if (stage === 'understanding' && plan?.business_profile) return 'complete';
  if (order < currentOrder) return 'complete';
  if (order === currentOrder) return 'current';
  return 'pending';
}

function truthTone(state?: string) {
  const normalized = String(state || '').toLowerCase();
  if (['ready', 'complete', 'active', 'healthy'].includes(normalized)) return 'ready';
  if (['blocked', 'failed', 'error'].includes(normalized)) return 'blocked';
  if (['pending', 'unknown', 'stale'].includes(normalized)) return 'pending';
  return 'neutral';
}

function Metric({ label, value, icon: Icon, tone = 'neutral', detail }: { label: string; value: string | number; icon: typeof Activity; tone?: string; detail?: string }) {
  return (
    <div className="cc-activation-metric">
      <div className={"cc-activation-metric-icon " + tone}><Icon size={15} /></div>
      <div className="min-w-0">
        <div className="cc-micro-label">{label}</div>
        <div className="cc-activation-metric-value">{value}</div>
        {detail && <div className="cc-activation-metric-detail">{detail}</div>}
      </div>
    </div>
  );
}

export function BusinessActivationPage() {
  const workspaceId = useStore((s) => s.workspaceId);
  const [description, setDescription] = useState('');
  const [profile, setProfile] = useState<any>(null);
  const [plan, setPlan] = useState<any>(null);
  const [readiness, setReadiness] = useState<ActivationState | null>(null);
  const [stage, setStage] = useState<Stage>('understanding');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [teachingText, setTeachingText] = useState('');
  const [extraction, setExtraction] = useState<any>(null);
  const [extracting, setExtracting] = useState(false);
  const [reviewEdits, setReviewEdits] = useState<Record<string, string>>({});
  const [reviewing, setReviewing] = useState<string | null>(null);
  const [reviewConfirmed, setReviewConfirmed] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [runtimeKnowledge, setRuntimeKnowledge] = useState<any[]>([]);
  const [runtimeReading, setRuntimeReading] = useState(false);
  const [agentQuestion, setAgentQuestion] = useState('');
  const [agentAnswer, setAgentAnswer] = useState<any>(null);
  const [agentAnswering, setAgentAnswering] = useState(false);
  const workspaceEpoch = useRef(0);
  const isCurrentWorkspaceRequest = (epoch: number, requestedWorkspace: string | null) =>
    epoch === workspaceEpoch.current && requestedWorkspace === useStore.getState().workspaceId;

  const refresh = useCallback(async () => {
    const requestEpoch = workspaceEpoch.current;
    const requestedWorkspace = workspaceId;
    if (!requestedWorkspace) {
      setReadiness(null);
      return;
    }
    setError(null);
    try {
      const r = await api.getBusinessActivationReadiness();
      // A late response from a previous workspace must never replace the
      // current workspace's readiness evidence.
      if (requestEpoch !== workspaceEpoch.current || requestedWorkspace !== useStore.getState().workspaceId) return;
      if (r?.workspace_id && r.workspace_id !== requestedWorkspace) {
        throw new Error('Readiness response workspace does not match the active workspace. Evidence was rejected.');
      }
      setReadiness(r);
      if (r?.activation?.status === 'active') setStage('activation');
      else if (r?.activation_ready) setStage('readiness');
    } catch (e) {
      if (requestEpoch === workspaceEpoch.current && requestedWorkspace === useStore.getState().workspaceId) setError(e);
    }
  }, [workspaceId]);

  useEffect(() => {
    // Business Activation contains workspace-owned plans, facts and answers.
    // Clear them synchronously on context change so one tenant's evidence is
    // never presented under another tenant's workspace heading.
    workspaceEpoch.current += 1;
    setDescription('');
    setProfile(null);
    setPlan(null);
    setReadiness(null);
    setStage('understanding');
    setError(null);
    setTeachingText('');
    setExtraction(null);
    setReviewEdits({});
    setReviewConfirmed(false);
    setRuntimeKnowledge([]);
    setAgentQuestion('');
    setAgentAnswer(null);
    setBusy(false);
    setExtracting(false);
    setReviewing(null);
    setConfirming(false);
    setRuntimeReading(false);
    setAgentAnswering(false);
    if (workspaceId) void refresh();
  }, [workspaceId, refresh]);

  const extractTeachingFacts = async () => {
    if (!workspaceId) return;
    if (teachingText.trim().length < 10) { setError(new Error('Describe the business in at least 10 characters.')); return; }
    const requestEpoch = workspaceEpoch.current;
    const requestedWorkspace = workspaceId;
    setExtracting(true);
    setError(null);
    try {
      const result = await api.extractBusinessActivationFacts({
        workspace_id: workspaceId,
        operator_text: teachingText.trim(),
        fact_types_in_scope: ['business_knowledge'],
      });
      if (!isCurrentWorkspaceRequest(requestEpoch, requestedWorkspace)) return;
      setExtraction(result?.data ?? result);
      setReviewEdits({});
      setReviewConfirmed(false);
    } catch (e) { if (isCurrentWorkspaceRequest(requestEpoch, requestedWorkspace)) setError(e); }
    finally { if (isCurrentWorkspaceRequest(requestEpoch, requestedWorkspace)) setExtracting(false); }
  };

  const reextractFact = async (factType: string, correctionText: string) => {
    if (!workspaceId || !extraction || correctionText.trim().length < 2) return;
    const requestEpoch = workspaceEpoch.current;
    const requestedWorkspace = workspaceId;
    setReviewing(factType);
    setError(null);
    try {
      const result = await api.reextractBusinessActivationReview({
        workspace_id: workspaceId,
        operator_text: teachingText.trim(),
        fact_type: factType,
        correction_text: correctionText.trim(),
      });
      const next = result?.data ?? result;
      if (!isCurrentWorkspaceRequest(requestEpoch, requestedWorkspace)) return;
      setExtraction((current: any) => ({
        ...(current || {}),
        proposed_facts: [
          ...(current?.proposed_facts || []).filter((fact: any) => fact.fact_type !== factType),
          ...(next?.proposed_facts || []),
        ],
        clarifications: [
          ...(current?.clarifications || []).filter((item: any) => item.fact_type !== factType),
          ...(next?.clarifications || []),
        ],
        extraction_id: next?.extraction_id || current?.extraction_id,
        extraction_confidence: next?.extraction_confidence ?? current?.extraction_confidence,
      }));
      setReviewEdits((current) => ({ ...current, [factType]: '' }));
      setReviewConfirmed(false);
    } catch (e) { if (isCurrentWorkspaceRequest(requestEpoch, requestedWorkspace)) setError(e); }
    finally { if (isCurrentWorkspaceRequest(requestEpoch, requestedWorkspace)) setReviewing(null); }
  };

  const reviewFacts = extraction?.proposed_facts || [];
  const reviewClarifications = extraction?.clarifications || [];
  const reviewBlocked = reviewClarifications.length > 0 || reviewFacts.length === 0;

  const readConfirmedKnowledge = async (facts: any[]) => {
    if (!workspaceId || !facts.length) return;
    const requestEpoch = workspaceEpoch.current;
    const requestedWorkspace = workspaceId;
    setRuntimeReading(true);
    setError(null);
    try {
      // One generalized Knowledge Plane read replaces per-category fan-out.
      // The backend still returns only confirmed/current facts and explicit
      // provenance; absence remains a refusal/handoff state.
      const result = await api.readBusinessActivationKnowledge({
        workspace_id: workspaceId,
        fact_type: 'business_knowledge',
        limit: 100,
      });
      const next = result?.data ?? result;
      if (!isCurrentWorkspaceRequest(requestEpoch, requestedWorkspace)) return;
      setRuntimeKnowledge([next]);
    } catch (e) { if (isCurrentWorkspaceRequest(requestEpoch, requestedWorkspace)) setError(e); }
    finally { if (isCurrentWorkspaceRequest(requestEpoch, requestedWorkspace)) setRuntimeReading(false); }
  };

  const confirmReviewedFacts = async () => {
    if (!workspaceId || !extraction || reviewBlocked) return;
    const requestEpoch = workspaceEpoch.current;
    const requestedWorkspace = workspaceId;
    setConfirming(true);
    setError(null);
    try {
      const result = await api.confirmBusinessActivationFacts({
        workspace_id: workspaceId,
        extraction_id: extraction.extraction_id,
        proposed_fact_ids: reviewFacts.map((fact: any) => fact.fact_id),
      });
      const next = result?.data ?? result;
      if (!isCurrentWorkspaceRequest(requestEpoch, requestedWorkspace)) return;
      if (next?.confirmed !== true || !Array.isArray(next?.facts) || next.facts.length === 0) {
        throw new Error('The confirmation endpoint did not return authoritative confirmed facts. The review remains unconfirmed.');
      }
      setReviewConfirmed(true);
      setExtraction((current: any) => ({ ...(current || {}), confirmed_facts: next.facts }));
      await readConfirmedKnowledge(next.facts);
    } catch (e) { if (isCurrentWorkspaceRequest(requestEpoch, requestedWorkspace)) setError(e); }
    finally { if (isCurrentWorkspaceRequest(requestEpoch, requestedWorkspace)) setConfirming(false); }
  };

  const askBusinessAgent = async () => {
    if (!workspaceId || agentQuestion.trim().length < 3) return;
    const requestEpoch = workspaceEpoch.current;
    const requestedWorkspace = workspaceId;
    setAgentAnswering(true);
    setError(null);
    try {
      const result = await api.answerBusinessActivationQuestion({
        workspace_id: workspaceId,
        question: agentQuestion.trim(),
      });
      if (!isCurrentWorkspaceRequest(requestEpoch, requestedWorkspace)) return;
      setAgentAnswer(result?.data ?? result);
    } catch (e) { if (isCurrentWorkspaceRequest(requestEpoch, requestedWorkspace)) setError(e); }
    finally { if (isCurrentWorkspaceRequest(requestEpoch, requestedWorkspace)) setAgentAnswering(false); }
  };

  const run = async (next: () => Promise<void>) => {
    const requestEpoch = workspaceEpoch.current;
    const requestedWorkspace = workspaceId;
    setBusy(true); setError(null);
    try { await next(); } catch (e) {
      if (isCurrentWorkspaceRequest(requestEpoch, requestedWorkspace)) setError(e instanceof ApiError ? e.message : String(e));
    } finally {
      if (isCurrentWorkspaceRequest(requestEpoch, requestedWorkspace)) setBusy(false);
    }
  };

  const understand = () => run(async () => {
    if (description.trim().length < 10) throw new Error('Describe the business in at least 10 characters.');
    const requestEpoch = workspaceEpoch.current;
    const requestedWorkspace = workspaceId;
    const result = await runGovernedCommand('onboarding.understand', { description: description.trim(), workspace_id: workspaceId });
    if (!result.ok) throw new Error(result.message);
    if (!isCurrentWorkspaceRequest(requestEpoch, requestedWorkspace)) return;
    setProfile((result as any).data?.data ?? (result as any).data?.profile ?? (result as any).data ?? null);
    setStage('planning');
  });

  const createPlan = () => run(async () => {
    const requestEpoch = workspaceEpoch.current;
    const requestedWorkspace = workspaceId;
    const result = await runGovernedCommand('onboarding.plan', { description: description.trim(), workspace_id: workspaceId });
    if (!result.ok) throw new Error(result.message);
    if (!isCurrentWorkspaceRequest(requestEpoch, requestedWorkspace)) return;
    setPlan((result as any).data?.data ?? (result as any).data?.plan ?? (result as any).data ?? null);
    setStage('provisioning');
  });

  const provision = () => run(async () => {
    if (!plan) throw new Error('Business plan is not available.');
    const requestEpoch = workspaceEpoch.current;
    const requestedWorkspace = workspaceId;
    const result = await runGovernedCommand('onboarding.provision', { plan, workspace_id: workspaceId });
    if (!result.ok) throw new Error(result.message);
    if (!isCurrentWorkspaceRequest(requestEpoch, requestedWorkspace)) return;
    setPlan((p: any) => ({ ...p, ...((result as any).data?.data ?? (result as any).data ?? {}) }));
    await refresh();
    if (!isCurrentWorkspaceRequest(requestEpoch, requestedWorkspace)) return;
    setStage('readiness');
  });

  const activate = () => run(async () => {
    if (readiness?.readiness_contract_available !== true || readiness.activation_ready !== true) {
      throw new Error('Runtime activation is unavailable until an authoritative readiness contract and activation command are implemented.');
    }
    throw new Error('KCPG does not expose an authoritative runtime activation command. Activation remains unavailable until that command and its verified postcondition are implemented.');
  });

  const checks = readiness?.checks || [];
  const readyCount = checks.filter((c) => c.state === 'ready').length;
  const requiredChecks = checks.filter((c) => c.required);
  const requiredReady = requiredChecks.filter((c) => c.state === 'ready').length;
  const active = readiness?.activation?.status === 'active';
  const backendBlocked = Boolean(error);
  const readinessPct = requiredChecks.length ? Math.round((requiredReady / requiredChecks.length) * 100) : null;
  const profileConfidence = typeof profile?.confidence === 'number' ? profile.confidence : null;

  const summary = useMemo(() => {
    if (active) return 'Runtime activation is evidenced. External actions remain behind KDO governance, policy, approvals and the Action Kernel.';
    if (readiness?.activation_ready) return 'Every currently required activation prerequisite is evidenced. The bounded activation command is available.';
    if (readiness?.blockers?.length) return 'Activation is held by authoritative readiness evidence. Resolve the blockers below; do not bypass the gate.';
    if (plan?.provisioned) return 'Provisioning is durable. The next boundary is readiness evidence, not an inferred “live” state.';
    if (plan) return 'The operating plan is ready. Provision it into this workspace to create durable runtime state.';
    if (profile) return 'Business understanding is available. Turn it into a deterministic operating plan before provisioning.';
    return 'Start with the same natural-language business intent KDO will eventually receive from the customer experience.';
  }, [active, readiness, plan, profile]);

  const currentIndex = stages.indexOf(stage);

  return (
    <div className="cc-activation-page">
      <div className="cc-activation-ambient" aria-hidden="true" />

      <header className="cc-activation-header">
        <div className="cc-activation-title-block">
          <div className="cc-eyebrow"><span className="cc-live-orb" /> SYSTEM COMMAND CENTER <span>/</span> BUSINESS ACTIVATION</div>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <h1 className="cc-activation-title inline-flex items-center gap-2">Business Activation <LiveStatusDot active={Boolean(readiness) && !error} label="Business activation backend responded successfully" /></h1>
            <span className={backendBlocked ? "cc-state-chip blocked" : active ? "cc-state-chip ready" : readiness?.blockers?.length ? "cc-state-chip blocked" : "cc-state-chip pending"}>
              <CircleDot size={11} /> {backendBlocked ? 'BACKEND BLOCKED' : active ? 'ACTIVE' : readiness?.blockers?.length ? 'GATE HELD' : readiness?.readiness_contract_available === false ? 'CONTRACT UNAVAILABLE' : 'WAITING'}
            </span>
          </div>
          <p className="cc-activation-subtitle">From business intent to a governed, evidence-backed operating organism.</p>
        </div>
        <div className="cc-activation-header-actions">
          <div className="cc-context-chip"><Fingerprint size={13} /><span>{workspaceId || 'WORKSPACE UNKNOWN'}</span></div>
          <button type="button" onClick={() => void refresh()} disabled={busy} className="cc-command-button secondary">
            <RefreshCw className={busy ? 'animate-spin' : ''} size={14} /> Refresh evidence
          </button>
        </div>
      </header>

      <section className="cc-activation-hero">
        <div className="cc-hero-copy">
          <div className="cc-micro-label">ACTIVATION CONTROL PLANE</div>
          <h2>Make the business <span>understandable.</span><br />Then make it operational.</h2>
          <p>{summary}</p>
          {error ? <CanonicalReadModelError error={error} onRetry={() => void refresh()} /> : null}
        </div>
        <div className="cc-readiness-orbit" aria-label={"Readiness " + (readinessPct == null ? 'unknown' : readinessPct + '%')}>
          <div className="cc-orbit-ring ring-one" />
          <div className="cc-orbit-ring ring-two" />
          <div className="cc-orbit-core">
            <span>{readinessPct == null ? '—' : readinessPct + '%'}</span>
            <small>READINESS</small>
          </div>
        </div>
      </section>

      <section className="rounded-[2rem] border border-cyan-300/15 bg-cyan-300/[.025] p-4 sm:p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div><div className="cc-micro-label">BUSINESS TEACHING / V1</div><h3 className="mt-1 text-lg font-semibold text-white">Tell KDO about the business.</h3><p className="mt-1 max-w-2xl text-xs leading-5 text-slate-500">KDO can learn structured or general business knowledge from natural language — products, services, policies, operations, locations, customers, payments, fulfillment, contacts, and other explicit business statements. Nothing is stored or used by agents until the operator confirms it.</p></div>
          <span className="rounded-full border border-cyan-300/15 bg-cyan-300/[.05] px-2.5 py-1 text-[9px] font-mono uppercase tracking-[.14em] text-cyan-200">GENERALIZED KNOWLEDGE</span>
        </div>
        <textarea value={teachingText} onChange={(e) => setTeachingText(e.target.value)} placeholder="Example: We are open Monday-Friday 9:00-17:00 EAT, Saturday 9:00-13:00, and Sunday is closed. Refunds are accepted within 14 days if the item is unused." className="mt-4 min-h-28 w-full resize-y rounded-2xl border border-white/[.08] bg-black/20 p-4 text-sm leading-6 text-slate-200 outline-none placeholder:text-slate-700 focus:border-cyan-300/30" />
        <div className="mt-3 flex justify-end"><button type="button" onClick={() => void extractTeachingFacts()} disabled={extracting || !workspaceId} className="cc-command-button secondary"><Sparkles size={14} />{extracting ? 'Extracting…' : 'Extract what I said'}</button></div>
        {extraction && <div className="mt-5 space-y-3">
          <div className="rounded-2xl border border-emerald-300/10 bg-emerald-300/[.025] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2"><div><div className="cc-micro-label">REVIEW / PROPOSED FACTS</div><div className="mt-1 text-xs text-slate-400">Edit one fact at a time. Re-extraction is scoped to that fact type.</div></div><span className={reviewConfirmed ? 'cc-state-chip ready' : reviewBlocked ? 'cc-state-chip blocked' : 'cc-state-chip pending'}>{reviewConfirmed ? 'REVIEWED' : reviewBlocked ? 'CLARIFICATION REQUIRED' : 'AWAITING CONFIRMATION'}</span></div>
            {reviewFacts.length ? reviewFacts.map((fact:any) => {
              const edit = reviewEdits[fact.fact_type] || '';
              return <div key={fact.fact_id} className="mt-3 rounded-xl border border-white/[.06] bg-black/15 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2"><div className="text-[10px] font-mono uppercase tracking-[.12em] text-emerald-200">{fact.fact_type}</div><span className="text-[9px] text-slate-600">confidence {fact.confidence}</span></div>
                <div className="mt-2 text-xs text-slate-200">{fact.predicate}: {fact.value !== null && typeof fact.value === 'object' ? <StructuredRecord value={fact.value}/> : String(fact.value ?? 'Not supplied')}</div>
                <div className="mt-2 text-[10px] leading-5 text-slate-500">You said: “{fact.source_span?.text}”</div>
                <div className="mt-3 flex flex-col gap-2 sm:flex-row"><input value={edit} onChange={(e) => setReviewEdits((current) => ({ ...current, [fact.fact_type]: e.target.value }))} placeholder="Correction, e.g. Actually we close at 18:00 EAT" className="min-w-0 flex-1 rounded-lg border border-white/[.08] bg-black/20 px-3 py-2 text-xs text-slate-200 outline-none focus:border-cyan-300/30" /><button type="button" onClick={() => void reextractFact(fact.fact_type, edit)} disabled={reviewing !== null || edit.trim().length < 2} className="cc-command-button secondary">{reviewing === fact.fact_type ? 'Re-extracting…' : 'Re-extract this fact'}</button></div>
              </div>;
            }) : <div className="mt-3 text-xs text-slate-500">No fact met the confidence threshold.</div>}
          </div>

          <div className="rounded-2xl border border-amber-300/10 bg-amber-300/[.025] p-4">
            <div className="cc-micro-label">NEEDS CLARIFICATION</div>
            {reviewClarifications.length ? reviewClarifications.map((item:any) => {
              const edit = reviewEdits[item.fact_type] || '';
              return <div key={item.clarification_id} className="mt-3 rounded-xl border border-white/[.06] bg-black/15 p-3 text-xs text-amber-100">
                <div>{item.reason}</div><div className="mt-2 text-[9px] text-slate-600">“{item.source_span?.text}”</div>
                <div className="mt-3 flex flex-col gap-2 sm:flex-row"><input value={edit} onChange={(e) => setReviewEdits((current) => ({ ...current, [item.fact_type]: e.target.value }))} placeholder="Answer the clarification in your own words" className="min-w-0 flex-1 rounded-lg border border-white/[.08] bg-black/20 px-3 py-2 text-xs text-slate-200 outline-none focus:border-amber-300/30" /><button type="button" onClick={() => void reextractFact(item.fact_type, edit)} disabled={reviewing !== null || edit.trim().length < 2} className="cc-command-button secondary">{reviewing === item.fact_type ? 'Re-extracting…' : 'Apply answer'}</button></div>
              </div>;
            }) : <div className="mt-3 text-xs text-slate-500">No clarification requested.</div>}
          </div>

          <div className="rounded-2xl border border-white/[.07] bg-white/[.015] p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div><div className="cc-micro-label">REVIEW GATE</div><div className="mt-1 text-xs text-slate-400">{reviewBlocked ? 'Resolve every clarification before confirming.' : 'The review is complete for this extraction.'}</div></div><button type="button" onClick={() => void confirmReviewedFacts()} disabled={reviewBlocked || reviewing !== null || confirming} className="cc-command-button primary">{confirming ? 'Confirming…' : reviewConfirmed ? 'Confirmed in Knowledge' : 'Confirm all'}</button></div>
            <div className="mt-3 rounded-xl border border-cyan-300/10 bg-cyan-300/[.025] p-3 text-[10px] leading-5 text-slate-500">{reviewConfirmed ? 'Confirmed facts are now durable Knowledge Plane state. New versions supersede prior active facts; replaying the same extraction is idempotent.' : 'Confirmation is explicit and durable. Unconfirmed proposals remain unavailable to agent runtime reads.'}</div>
            <div className="mt-3 break-all text-[9px] text-slate-600">extraction {extraction.extraction_id} · confidence {extraction.extraction_confidence} · confirmed {extraction.confirmed_facts?.length ?? 0}</div>
          </div>

          {reviewConfirmed && <div className="rounded-2xl border border-emerald-300/10 bg-emerald-300/[.02] p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div><div className="cc-micro-label">RUNTIME KNOWLEDGE READ</div><div className="mt-1 text-xs text-slate-400">Only confirmed, current Knowledge Plane facts are eligible for runtime use. Each result carries its source span and extraction provenance.</div></div>
              <button type="button" onClick={() => void readConfirmedKnowledge(extraction.confirmed_facts || reviewFacts)} disabled={runtimeReading} className="cc-command-button secondary">{runtimeReading ? 'Reading…' : 'Refresh read path'}</button>
            </div>
            <div className="mt-3 grid gap-2">
              {runtimeKnowledge.length ? runtimeKnowledge.map((result:any, index:number) => <div key={String(result?.facts?.[0]?.fact_type || index)} className="rounded-xl border border-white/[.06] bg-black/15 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2"><span className="text-[10px] font-mono uppercase tracking-[.12em] text-slate-400">{result?.facts?.[0]?.fact_type || 'knowledge'}</span><span className={result?.answerable ? 'cc-state-chip ready' : 'cc-state-chip blocked'}>{result?.status || 'UNKNOWN'}</span></div>
                {result?.answerable ? <div className="mt-2 space-y-2">{(result.facts || []).map((fact:any) => <div key={fact.fact_id} className="rounded-lg border border-white/[.05] bg-white/[.01] p-2.5 text-xs text-slate-300"><div className="font-medium text-slate-200">{String(fact.value)}</div><div className="mt-1 text-[9px] text-slate-600">source: {fact.source} · extraction: {fact.extraction_id}</div><div className="mt-1 text-[9px] text-slate-500">“{fact.source_span?.text || 'source span unavailable'}”</div></div>)}</div> : <div className="mt-2 text-xs text-amber-200">No confirmed knowledge covers this scope. Runtime must refuse or hand off; it must not infer an answer.</div>}
              </div>) : <div className="text-xs text-slate-500">No runtime read has been projected yet.</div>}
            </div>
          </div>}
        </div>}

        {reviewConfirmed && <div className="mt-3 rounded-2xl border border-violet-300/10 bg-violet-300/[.02] p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div><div className="cc-micro-label">AGENT RUNTIME / GROUNDED ANSWER</div><div className="mt-1 text-xs leading-5 text-slate-400">Ask about the business. Answers are generated only from confirmed current Knowledge Plane facts; missing coverage becomes an explicit refusal or handoff.</div></div>
            <span className="rounded-full border border-violet-300/15 bg-violet-300/[.05] px-2.5 py-1 text-[9px] font-mono uppercase tracking-[.14em] text-violet-200">READ-ONLY RUNTIME</span>
          </div>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <input value={agentQuestion} onChange={(e) => setAgentQuestion(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') void askBusinessAgent(); }} placeholder="Example: What payment methods do you accept?" className="min-w-0 flex-1 rounded-xl border border-white/[.08] bg-black/20 px-3 py-3 text-xs text-slate-200 outline-none focus:border-violet-300/30" />
            <button type="button" onClick={() => void askBusinessAgent()} disabled={agentAnswering || agentQuestion.trim().length < 3} className="cc-command-button secondary">{agentAnswering ? 'Checking Knowledge…' : 'Ask KDO'}</button>
          </div>
          {agentAnswer && <div className="mt-3 rounded-xl border border-white/[.06] bg-black/15 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2"><span className="text-[10px] font-mono uppercase tracking-[.12em] text-slate-400">{agentAnswer.knowledge_scope || 'knowledge scope unresolved'}</span><span className={agentAnswer.answerable ? 'cc-state-chip ready' : 'cc-state-chip blocked'}>{agentAnswer.status}</span></div>
            {agentAnswer.answerable ? <div className="mt-3 text-sm leading-6 text-slate-200">{agentAnswer.answer}</div> : <div className="mt-3 text-xs leading-5 text-amber-200">I can’t provide a confirmed answer from the Knowledge Plane. {agentAnswer.handoff_required ? 'This question must be handed off or confirmed by the operator.' : 'More explicit knowledge scope is required.'}</div>}
            {agentAnswer.citations?.length ? <div className="mt-3 space-y-2"><div className="cc-micro-label">PROVENANCE</div>{agentAnswer.citations.map((citation:any) => <div key={citation.fact_id} className="rounded-lg border border-white/[.05] bg-white/[.01] p-2 text-[9px] leading-4 text-slate-500">source: {citation.source} · extraction: {citation.extraction_id}<br />“{citation.source_span?.text || 'source span unavailable'}”</div>)}</div> : null}
          </div>}
        </div>}
      </section>

      <section className="cc-activation-metrics">
        <Metric label="UNDERSTANDING" value={backendBlocked ? 'BLOCKED' : profile ? 'EVIDENCED' : 'WAITING'} icon={BrainCircuit} tone={profile ? 'ready' : 'neutral'} detail={profile ? String(profile.business_type || 'business') + ' · ' + String(profile.industry || 'industry') : 'No profile inferred'} />
        <Metric label="WORKFORCE" value={plan ? (plan.workers?.length ?? '—') : '—'} icon={UsersRound} tone={plan?.workers?.length ? 'ready' : 'neutral'} detail="proposed workers" />
        <Metric label="RULES" value={plan ? (plan.rules?.length ?? '—') : '—'} icon={Layers3} tone={plan?.rules?.length ? 'ready' : 'neutral'} detail="deterministic controls" />
        <Metric label="CONNECTORS" value={plan ? (plan.connectors?.length ?? '—') : '—'} icon={Database} tone={plan?.connectors?.length ? 'ready' : 'neutral'} detail="required external boundaries" />
        <Metric label="GATE" value={checks.length ? String(readyCount) + '/' + String(checks.length) : '—'} icon={Gauge} tone={active ? 'ready' : readiness?.blockers?.length ? 'blocked' : 'neutral'} detail="readiness checks" />
      </section>

      <section className="cc-activation-rail" aria-label="Activation lifecycle">
        {stages.map((s, index) => {
          const state = stageState(s, stage, plan, readiness);
          const meta = stageMeta[s];
          const Icon = meta.icon;
          return (
            <div key={s} className={"cc-stage " + state}>
              <div className="cc-stage-node">{state === 'complete' ? <Check size={14} /> : <Icon size={14} />}</div>
              <div className="cc-stage-copy"><div>{meta.label}</div><small>{meta.kicker}</small></div>
              {index < stages.length - 1 && <div className={"cc-stage-line " + (index < currentIndex ? "complete" : "")} />}
            </div>
          );
        })}
      </section>

      <div className="cc-activation-grid">
        <section className="cc-command-card intent-card">
          <div className="cc-card-header">
            <div><div className="cc-micro-label">01 / BUSINESS INTENT</div><h3>Tell KDO what this business needs to become.</h3></div>
            <Sparkles size={18} className="cc-header-icon" />
          </div>
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Example: We run a local coffee shop in Lilongwe. We need a website, regular social content, customer follow-up and a way to understand what brings people back." className="cc-activation-input" />
          <div className="cc-input-footer">
            <span>{description.length} characters · natural language</span>
            <button type="button" onClick={understand} disabled={busy} className="cc-command-button primary"><Sparkles size={14} /> Understand business <ArrowRight size={14} /></button>
          </div>
          {profile && (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="cc-profile-panel">
              <div className="cc-profile-head"><span>BUSINESS UNDERSTANDING</span><strong>{profileConfidence == null ? 'Confidence unavailable' : Math.round(profileConfidence * 100) + '% confidence'}</strong></div>
              <div className="cc-profile-grid">
                {[['TYPE', profile.business_type], ['INDUSTRY', profile.industry], ['SIZE', profile.size], ['SOURCE', profile.source]].map(([label, value]) => <div key={String(label)}><span>{label}</span><strong>{String(value || 'UNKNOWN')}</strong></div>)}
              </div>
              <button type="button" onClick={createPlan} disabled={busy} className="cc-command-button secondary full">Generate deterministic operating plan <ChevronRight size={14} /></button>
            </motion.div>
          )}
        </section>

        <section className="cc-command-card plan-card">
          <div className="cc-card-header">
            <div><div className="cc-micro-label">02 / OPERATING MODEL</div><h3>What KDO intends to provision.</h3></div>
            <Layers3 size={18} className="cc-header-icon" />
          </div>
          {!plan ? (
            <div className="cc-empty-state"><LockKeyhole size={19} /><span>Plan not generated</span><small>Understanding must be evidenced before an operating plan is admitted.</small></div>
          ) : (
            <div className="cc-plan-stack">
              <div className="cc-plan-row"><UsersRound size={15} /><span>Workers</span><strong>{plan.workers?.length ?? 0}</strong></div>
              <div className="cc-plan-row"><Zap size={15} /><span>Rules</span><strong>{plan.rules?.length ?? 0}</strong></div>
              <div className="cc-plan-row"><Database size={15} /><span>Connectors</span><strong>{plan.connectors?.length ?? 0}</strong></div>
              <div className="cc-plan-row"><Sparkles size={15} /><span>Content pillars</span><strong>{plan.content_pillars?.length ?? 0}</strong></div>
              <div className={"cc-provision-state " + (plan.provisioned ? "ready" : "pending")}><span className="cc-state-dot" /> {plan.provisioned ? 'DURABLY PROVISIONED' : 'READY TO PROVISION'}</div>
              {!plan.provisioned && <button type="button" onClick={provision} disabled={busy} className="cc-command-button warning full">Provision workspace <ArrowRight size={14} /></button>}
            </div>
          )}
        </section>
      </div>

      <section className="cc-command-card readiness-card">
        <div className="cc-card-header">
          <div><div className="cc-micro-label">03 / READINESS KERNEL</div><h3>Activation is an evidence gate, not a button.</h3><p className="mt-1 text-xs text-slate-500">Workspace-scoped readiness is refreshed from the backend; missing evidence stays unknown.</p></div>
          <div className="flex items-center gap-2"><button type="button" onClick={() => void refresh()} disabled={busy} className="cc-command-button secondary"><RefreshCw size={13} /> Refresh evidence</button><ShieldCheck size={19} className="cc-header-icon" /></div>
        </div>
        <div className="cc-readiness-layout">
          <div className="cc-check-matrix">
            {checks.length ? checks.map((check) => {
              const tone = truthTone(check.state);
              return <div key={check.key} className="cc-check-row">
                <div className={"cc-check-icon " + tone}>{tone === 'ready' ? <Check size={13} /> : tone === 'blocked' ? <AlertTriangle size={13} /> : <Activity size={13} />}</div>
                <div className="min-w-0 flex-1"><strong>{check.key}</strong><span>{check.detail}</span></div>
                <em>{check.state}</em>
              </div>;
            }) : <div className="cc-empty-state compact"><Activity size={18} /><span>{backendBlocked ? 'Backend unavailable' : 'Awaiting backend evidence'}</span><small>{backendBlocked ? 'This is a transport/read-model failure, not an operator-not-started state.' : 'No readiness state is inferred locally.'}</small></div>}
          </div>
          <div className="cc-gate-panel">
            <div className="cc-gate-top"><span>REQUIRED EVIDENCE</span><strong>{requiredChecks.length ? requiredReady + '/' + requiredChecks.length : 'UNKNOWN'}</strong></div>
            <div className="cc-progress">{readinessPct == null ? <span className="cc-progress-unknown">Awaiting required evidence</span> : <motion.div animate={{ width: String(readinessPct) + "%" }} transition={{ duration: 0.5 }} />}</div>
            <div className="cc-gate-verdict"><span className={backendBlocked ? "cc-state-chip blocked" : active ? "cc-state-chip ready" : readiness?.blockers?.length ? "cc-state-chip blocked" : "cc-state-chip pending"}><CircleDot size={10} /> {backendBlocked ? 'BACKEND BLOCKED' : active ? 'ACTIVATION ACTIVE' : readiness?.activation_ready ? 'READY TO ACTIVATE' : 'NOT ADMITTED'}</span></div>
            {readiness?.blockers?.length ? <div className="cc-blockers"><div className="cc-micro-label">BLOCKERS</div>{readiness.blockers.map((blocker) => <div key={blocker}><AlertTriangle size={12} />{blocker}</div>)}</div> : readiness?.readiness_contract_available === true ? <div className="cc-no-blockers"><CheckCircle2 size={14} /> Backend reports no blockers in this readiness response.</div> : <div className="cc-empty-state compact"><Activity size={14} /><span>Activation gate not established</span><small>Runtime activation is unavailable: the backend exposes knowledge reads and provisioning, but no verified activation-readiness or activation result. Activation remains locked.</small></div>}
            <button type="button" onClick={activate} disabled={busy || readiness?.readiness_contract_available !== true || !readiness?.activation_ready || active} className="cc-command-button activate full"><Play size={14} />{active ? 'Business runtime active' : readiness?.readiness_contract_available === false ? 'Activation unavailable' : 'Activate bounded runtime'}</button>
            <p>Activation never bypasses authorization, policy, approval, Action Kernel, connector governance, durable execution, verification or reconciliation.</p>
          </div>
        </div>
      </section>

      <section className="cc-activation-footer-note">
        <div><LockKeyhole size={14} /><span><strong>CONTROL PLANE BOUNDARY</strong> · Understanding and provisioning create state; activation only admits a proven runtime.</span></div>
        <span>REAL BACKEND · NO SYNTHETIC HEALTH</span>
      </section>

      <AnimatePresence>{busy && <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="cc-command-busy"><Activity size={13} /> synchronizing authoritative state</motion.div>}</AnimatePresence>
    </div>
  );
}

export { BusinessActivationPage as default };
