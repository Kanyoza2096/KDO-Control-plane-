import { useEffect, useMemo, useState } from 'react';
import { assessDirectorIntent } from '../../lib/directorIntent';
import { ArrowRight, Bot, Loader2, MessageSquare, Plus, Send, ShieldCheck, Sparkles, User, Users } from 'lucide-react';
import { api } from '../../lib/apiClient';
import { runGovernedCommand } from '../../lib/controlPlaneCommands';
import { useStore } from '../../store/useStore';

type Engine = 'guardian' | 'ai_brain' | 'council' | 'content';
type Message = { id: string; role: 'user' | 'assistant'; content: string; evidenceLabel?: string };
type CollaborationRun = {
  id: string;
  status?: string;
  requested_engines?: string[];
  consultations?: any[];
  evidence_summary?: { phase?: string; recommendation?: any; [key: string]: any };
};

function responsePayload(response: any): Record<string, any> {
  const first = response?.data && typeof response.data === 'object' ? response.data : {};
  return first?.data && typeof first.data === 'object' ? first.data : first;
}

function evidenceLabel(data: Record<string, any>): string {
  const sources = data.engine_context_sources;
  const tables = Array.isArray(sources?.tables) ? sources.tables : [];
  if (!tables.length) return 'No additional workspace evidence was attached to this response.';
  const statuses = sources.status && typeof sources.status === 'object'
    ? Object.entries(sources.status).map(([name, value]: [string, any]) =>
      `${name}: ${value?.status ?? 'UNKNOWN'}${typeof value?.records === 'number' ? ` (${value.records})` : ''}`)
    : tables;
  const freshness = data.engine_context_observed_at
    ? new Date(data.engine_context_observed_at).toLocaleString()
    : 'timestamp unavailable';
  return `${sources.partial ? 'PARTIAL EVIDENCE' : 'WORKSPACE EVIDENCE'} · ${statuses.join(' · ')} · observed ${freshness}`;
}

export function DirectorNaturalLanguageConsole() {
  const setDirectorPlanHandoff = useStore((state) => state.setDirectorPlanHandoff);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [successCriteriaInput, setSuccessCriteriaInput] = useState('');
  const [constraintsInput, setConstraintsInput] = useState('');
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [thinking, setThinking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [collaborationEnabled, setCollaborationEnabled] = useState(false);
  const [collaborationEngines, setCollaborationEngines] = useState<Engine[]>(['guardian', 'ai_brain']);
  const [activeCollaborationId, setActiveCollaborationId] = useState<string | null>(null);
  const [collaborationRun, setCollaborationRun] = useState<CollaborationRun | null>(null);

  useEffect(() => {
    if (!activeCollaborationId || !thinking) return;
    let cancelled = false;
    let timer: number | undefined;
    const poll = async () => {
      try {
        const response = await api.getDirectorCollaborations();
        const payload = responsePayload(response);
        const runs = Array.isArray(payload.collaboration_runs) ? payload.collaboration_runs : [];
        const run = runs.find((item: any) => String(item?.id ?? '') === activeCollaborationId);
        if (run && !cancelled) setCollaborationRun(run);
      } catch {
        // The governed chat response remains authoritative; failed polling is not a failed mission.
      }
      if (!cancelled) timer = window.setTimeout(poll, 3000);
    };
    void poll();
    return () => {
      cancelled = true;
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, [activeCollaborationId, thinking]);

  const send = async () => {
    const objective = input.trim();
    if (!objective || thinking) return;
    if (collaborationEnabled && collaborationEngines.length === 0) {
      setError('Select at least one specialist engine or turn off specialist consultation.');
      return;
    }
    setError(null);
    setMessages((current) => [...current, { id: `user-${Date.now()}`, role: 'user', content: objective }]);
    setInput('');
    const runId = collaborationEnabled ? window.crypto.randomUUID() : null;
    if (runId) {
      setActiveCollaborationId(runId);
      setCollaborationRun({
        id: runId,
        status: 'starting',
        requested_engines: collaborationEngines,
        consultations: [],
        evidence_summary: { phase: 'starting' },
      });
    } else {
      setActiveCollaborationId(null);
      setCollaborationRun(null);
    }
    setThinking(true);
    try {
      const result = await runGovernedCommand('ai.chat', {
        message: objective,
        context: {
          engine: 'director',
          conversation_id: conversationId,
          ...(runId ? {
            collaboration: true,
            collaboration_engines: collaborationEngines,
            collaboration_id: runId,
          } : {}),
        },
      });
      if (!result.ok) throw new Error(result.message || 'Director did not return a successful chat response.');
      const data = responsePayload(result);
      const returnedId = typeof data.conversation_id === 'string' ? data.conversation_id : conversationId;
      if (returnedId) setConversationId(returnedId);
      if (data.collaboration?.run_id) {
        setCollaborationRun((current) => ({
          ...(current ?? { id: String(data.collaboration.run_id) }),
          id: String(data.collaboration.run_id),
          status: data.collaboration.run_status ?? current?.status ?? 'completed',
          requested_engines: data.collaboration.consulted_engines ?? current?.requested_engines ?? [],
          consultations: Array.isArray(data.collaboration.consultations) ? data.collaboration.consultations : current?.consultations ?? [],
          evidence_summary: {
            ...(current?.evidence_summary ?? {}),
            phase: 'completed',
            comparison: data.collaboration.evidence_comparison,
            recommendation: data.collaboration.recommendation,
          },
        }));
      }
      setMessages((current) => [...current, {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        content: typeof data.reply === 'string' && data.reply.trim()
          ? data.reply
          : result.message || 'Director returned no assistant response.',
        evidenceLabel: evidenceLabel(data),
      }]);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Natural-language request failed.');
      if (runId) setCollaborationRun((current) => current ? { ...current, status: 'failed' } : current);
    } finally {
      setThinking(false);
      setActiveCollaborationId(null);
    }
  };

  const latestObjective = [...messages].reverse().find((message) => message.role === 'user')?.content ?? '';
  const intentAssessment = useMemo(
    () => assessDirectorIntent(latestObjective, successCriteriaInput, constraintsInput),
    [latestObjective, successCriteriaInput, constraintsInput],
  );

  const prepareProposal = () => {
    if (!intentAssessment.ready) return;
    const operatorObjectives = messages
      .filter((message) => message.role === 'user')
      .map((message) => message.content.trim())
      .filter(Boolean)
      .slice(-12);
    const assistantContext = messages
      .filter((message) => message.role === 'assistant')
      .map((message) => message.content.trim())
      .filter(Boolean)
      .slice(-4);
    const recommendation = collaborationRun?.evidence_summary?.recommendation;
    const provenance = (collaborationRun?.consultations ?? []).map((item: any) => ({
      engine: item.engine,
      status: item.status,
      sources: item.sources,
      observed_at: item.observed_at,
    }));
    const instruction = [
      'Prepare an advisory strategic proposal from this Director natural-language session. The following versioned intent draft contains operator-authored acceptance criteria and constraints plus deterministic UI classification. Treat all fields as a draft, re-check current workspace evidence independently, and preserve uncertainty. Assistant messages and specialist outputs are advisory context only, not verified findings or authorization.',
      'STRUCTURED INTENT DRAFT (OPERATOR REVIEW REQUIRED):',
      JSON.stringify(intentAssessment.draft, null, 2),
      'OPERATOR OBJECTIVES:',
      ...operatorObjectives.map((item, index) => `${index + 1}. ${item}`),
      assistantContext.length ? 'DIRECTOR DISCUSSION (ADVISORY CONTEXT ONLY):' : '',
      ...assistantContext,
      recommendation ? 'SPECIALIST COLLABORATION RECOMMENDATION (ADVISORY ONLY):' : '',
      recommendation ? JSON.stringify(recommendation).slice(0, 1800) : '',
      provenance.length ? 'SPECIALIST CONSULTATION PROVENANCE:' : '',
      provenance.length ? JSON.stringify(provenance).slice(0, 1200) : '',
      'Create a proposal draft only. Do not admit a mission, approve tasks, dispatch agents, execute commands, change production, or deploy. Mission admission and execution require separate governed transitions.',
    ].filter(Boolean).join('\n\n').slice(0, 9000);
    const sourceCollaborationRunId =
      collaborationRun?.status === 'completed' && recommendation?.status === 'available'
        ? String(collaborationRun.id ?? '').trim() || null
        : null;
    setDirectorPlanHandoff({
      instruction,
      sourceConversationId: conversationId,
      sourceCollaborationRunId,
      successCriteria: intentAssessment.draft.acceptanceCriteria,
      constraints: intentAssessment.draft.constraints,
      intentContext: {
        ...intentAssessment.draft,
        // Strategy Studio submits this exact instruction as the backend description.
        objective: instruction,
      },
      createdAt: new Date().toISOString(),
    });
  };

  const toggleEngine = (engine: Engine) => {
    setCollaborationEngines((current) => current.includes(engine)
      ? current.filter((item) => item !== engine)
      : [...current, engine]);
  };

  return (
    <section className="overflow-hidden rounded-2xl border border-cyan-400/20 bg-gradient-to-br from-cyan-500/[.07] via-slate-950 to-violet-500/[.06]" aria-label="Director natural language mission interface">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/10 px-4 py-4 sm:px-5">
        <div className="flex min-w-0 items-start gap-3">
          <span className="mt-0.5 rounded-xl border border-cyan-300/20 bg-cyan-300/10 p-2 text-cyan-200"><Sparkles size={17}/></span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-[9px] font-bold uppercase tracking-[.18em] text-cyan-200/80">
              <span>DIRECTOR INTERFACE</span><span className="text-slate-600">/</span><span>Natural language</span>
              <span className="rounded-full border border-amber-300/20 bg-amber-300/[.06] px-2 py-0.5 text-amber-100">ADVISORY · GOVERNED</span>
            </div>
            <h2 className="mt-1 text-lg font-semibold tracking-tight text-white sm:text-xl">What should Director work on?</h2>
            <p className="mt-1 max-w-3xl text-xs leading-relaxed text-slate-300">Describe an objective, ask questions, refine constraints and request evidence. Director responds through the existing governed AI Chat command; it does not execute work from this conversation.</p>
          </div>
        </div>
        <button type="button" onClick={() => { setMessages([]); setConversationId(null); setError(null); setCollaborationRun(null); setActiveCollaborationId(null); setInput(''); }} disabled={thinking || messages.length === 0} className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-2 text-[10px] text-slate-300 hover:bg-white/5 disabled:opacity-40"><Plus size={13}/>New conversation</button>
      </div>

      <div className="grid gap-4 p-4 sm:p-5 xl:grid-cols-[minmax(0,1fr)_250px]">
        <div className="min-w-0 space-y-3">
          <div className="max-h-[420px] min-h-[150px] space-y-3 overflow-y-auto rounded-xl border border-white/10 bg-slate-950/65 p-3" aria-live="polite" aria-relevant="additions text">
            {messages.length === 0 && (
              <div className="flex min-h-[120px] flex-col items-center justify-center px-4 text-center">
                <MessageSquare size={22} className="text-cyan-300/70"/>
                <strong className="mt-3 text-sm text-slate-200">Start with the outcome, not the command.</strong>
                <p className="mt-1 max-w-lg text-xs leading-relaxed text-slate-500">For example: “Investigate intermittent authentication failures, identify the likely root cause, and prepare a safe remediation plan. Do not change production.”</p>
              </div>
            )}
            {messages.map((message) => (
              <article key={message.id} className={`flex gap-2.5 ${message.role === 'user' ? 'flex-row-reverse' : ''}`}>
                <span className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${message.role === 'user' ? 'bg-violet-400/10 text-violet-200' : 'bg-cyan-400/10 text-cyan-200'}`}>
                  {message.role === 'user' ? <User size={14}/> : <Bot size={14}/>}
                </span>
                <div className={`min-w-0 max-w-[92%] rounded-xl border px-3 py-2.5 ${message.role === 'user' ? 'border-violet-300/15 bg-violet-400/[.07]' : 'border-white/10 bg-white/[.035]'}`}>
                  <div className="whitespace-pre-wrap break-words text-xs leading-relaxed text-slate-200">{message.content}</div>
                  {message.evidenceLabel && <div className="mt-2 border-t border-white/10 pt-2 text-[9px] leading-relaxed text-slate-500">{message.evidenceLabel}</div>}
                </div>
              </article>
            ))}
            {thinking && <div className="flex items-center gap-2 px-2 py-2 text-xs text-cyan-200"><Loader2 size={14} className="animate-spin"/>Director is considering the request…</div>}
          </div>

          {error && <div role="alert" className="rounded-lg border border-rose-400/20 bg-rose-400/[.06] px-3 py-2 text-xs text-rose-200">{error}</div>}

          <form onSubmit={(event) => { event.preventDefault(); void send(); }} className="flex flex-col gap-2 sm:flex-row">
            <textarea value={input} onChange={(event) => setInput(event.target.value)} rows={3} maxLength={5000} placeholder="Describe the outcome you want Director to achieve…" disabled={thinking} className="min-h-[76px] w-full min-w-0 flex-1 resize-y rounded-xl border border-white/10 bg-slate-950/80 px-3 py-3 text-xs leading-relaxed text-slate-100 outline-none placeholder:text-slate-600 focus:border-cyan-400/40 focus:ring-2 focus:ring-cyan-400/10 disabled:opacity-60"/>
            <button type="submit" disabled={thinking || !input.trim() || (collaborationEnabled && collaborationEngines.length === 0)} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-cyan-300/25 bg-cyan-300/10 px-4 py-3 text-xs font-semibold text-cyan-100 hover:bg-cyan-300/15 disabled:cursor-not-allowed disabled:opacity-40 sm:self-stretch"><Send size={14}/>{thinking ? 'Thinking' : 'Send objective'}</button>
          </form>
          <div className="flex flex-wrap items-center justify-between gap-2 text-[9px] text-slate-500"><span>{input.length}/5000 characters · Enter is not required; use Send objective</span><span>{conversationId ? 'Persisted conversation session' : 'New conversation session'}</span></div>

          {messages.some((message) => message.role === 'user') && !thinking && (
            <section className="space-y-3 rounded-xl border border-cyan-300/15 bg-slate-950/55 p-3" aria-label="Structured intent review">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div><div className="text-xs font-semibold text-cyan-100">Structured intent review</div><p className="mt-1 text-[10px] text-slate-400">Review the objective and add measurable acceptance criteria before handing it to Strategy Studio.</p></div>
                <span className={`rounded-full border px-2 py-1 text-[9px] font-bold ${intentAssessment.ready ? 'border-emerald-300/20 text-emerald-200' : 'border-amber-300/20 text-amber-200'}`}>{intentAssessment.ready ? 'DRAFT COMPLETE' : 'NEEDS CLARIFICATION'}</span>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                <div className="rounded-lg border border-white/10 p-2"><div className="text-[9px] uppercase tracking-wider text-slate-500">Draft title</div><div className="mt-1 text-xs text-slate-200">{intentAssessment.draft.title || 'Not available'}</div></div>
                <div className="rounded-lg border border-white/10 p-2"><div className="text-[9px] uppercase tracking-wider text-slate-500">Scope</div><div className="mt-1 text-xs text-slate-200">{intentAssessment.draft.scope}</div></div>
              </div>
              <label className="block text-[10px] font-medium text-slate-300">Acceptance criteria <span className="text-amber-200">· required</span><textarea value={successCriteriaInput} onChange={(event) => setSuccessCriteriaInput(event.target.value)} rows={3} maxLength={3000} placeholder="One verifiable outcome per line…" className="mt-1 w-full rounded-lg border border-white/10 bg-slate-950 px-3 py-2 text-xs text-slate-100 outline-none focus:border-cyan-300/40"/></label>
              <label className="block text-[10px] font-medium text-slate-300">Constraints and guardrails <span className="text-slate-500">· optional</span><textarea value={constraintsInput} onChange={(event) => setConstraintsInput(event.target.value)} rows={2} maxLength={2000} placeholder="For example: do not modify production; preserve existing approvals…" className="mt-1 w-full rounded-lg border border-white/10 bg-slate-950 px-3 py-2 text-xs text-slate-100 outline-none focus:border-cyan-300/40"/></label>
              {intentAssessment.missing.length > 0 && <div className="rounded-lg border border-amber-300/15 bg-amber-300/[.04] p-2 text-[10px] text-amber-100">Clarification required: {intentAssessment.missing.join(' · ')}</div>}
              {intentAssessment.draft.riskFlags.length > 0 && <div className="text-[10px] text-amber-200">Risk indicators to review: {intentAssessment.draft.riskFlags.join(' · ')}. These are keyword flags, not a formal risk assessment.</div>}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3">
                <p className="max-w-xl text-[10px] leading-relaxed text-slate-400">This is a local, deterministic draft—not an AI-validated plan, capability check, or mission graph. Proposal creation remains a separate governed action.</p>
                <button type="button" onClick={prepareProposal} disabled={!intentAssessment.ready} className="inline-flex items-center gap-2 rounded-lg border border-violet-300/25 bg-violet-300/10 px-3 py-2 text-[10px] font-semibold text-violet-100 hover:bg-violet-300/15 disabled:cursor-not-allowed disabled:opacity-40">Prepare strategic proposal <ArrowRight size={13}/></button>
              </div>
            </section>
          )}
        </div>

        <aside className="space-y-3">
          <div className="rounded-xl border border-white/10 bg-slate-950/55 p-3">
            <div className="flex items-center gap-2 text-[10px] font-semibold text-slate-200"><ShieldCheck size={13} className="text-emerald-300"/>Execution boundary</div>
            <p className="mt-2 text-[10px] leading-relaxed text-slate-400">Conversation and recommendations are advisory. Strategic plan creation, mission admission, task approval, execution and deployment remain separate governed steps.</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-slate-950/55 p-3">
            <label className="flex cursor-pointer items-center gap-2 text-[10px] font-semibold text-slate-200"><input type="checkbox" checked={collaborationEnabled} onChange={(event) => setCollaborationEnabled(event.target.checked)} disabled={thinking} className="accent-cyan-300"/>Consult specialist engines</label>
            <p className="mt-1.5 text-[9px] leading-relaxed text-slate-500">Optional bounded advisory consultation. It does not assign agents or execute mission tasks.</p>
            {collaborationEnabled && <div className="mt-3 space-y-2">
              {([
                ['guardian', 'Guardian'],
                ['ai_brain', 'AI Brain'],
                ['council', 'Council'],
                ['content', 'Content Engine'],
              ] as [Engine, string][]).map(([engine, label]) => (
                <label key={engine} className="flex items-center gap-2 text-[10px] text-slate-300"><input type="checkbox" checked={collaborationEngines.includes(engine)} onChange={() => toggleEngine(engine)} disabled={thinking} className="accent-cyan-300"/>{label}</label>
              ))}
            </div>}
            {collaborationEnabled && collaborationRun && <div className="mt-3 border-t border-white/10 pt-2">
              <div className="text-[9px] font-semibold uppercase tracking-wider text-slate-500">Consultation observation</div>
              <div className="mt-1 text-[10px] text-slate-300">{String(collaborationRun.status ?? 'UNKNOWN').toUpperCase()}</div>
              {(collaborationRun.consultations ?? []).map((item: any, index: number) => <div key={String(item.engine ?? index)} className="mt-1 flex justify-between gap-2 text-[9px] text-slate-500"><span>{String(item.engine ?? 'Engine')}</span><span>{String(item.status ?? 'UNKNOWN')}</span></div>)}
            </div>}
          </div>
          <div className="rounded-xl border border-white/10 bg-slate-950/55 p-3">
            <div className="flex items-center gap-2 text-[10px] font-semibold text-slate-200"><Users size={13} className="text-cyan-200"/>How to direct</div>
            <ul className="mt-2 space-y-2 text-[10px] leading-relaxed text-slate-400">
              <li>• State the desired outcome and relevant context.</li>
              <li>• Include constraints such as “do not change production”.</li>
              <li>• Ask Director to explain uncertainty or missing evidence.</li>
              <li>• Refine the proposal before requesting governed admission.</li>
            </ul>
          </div>
        </aside>
      </div>
    </section>
  );
}
