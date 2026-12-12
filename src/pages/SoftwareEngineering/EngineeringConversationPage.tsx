import { useCallback, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { Activity, ArrowUp, CheckCircle2, ChevronDown, GitBranch, Loader2, MessageSquare, Paperclip, RefreshCw, Sparkles, XCircle } from 'lucide-react';
import { api } from '../../lib/apiClient';
import { useStore } from '../../store/useStore';
import { buildRepositoryBindingPayload, DEFAULT_BASE_REF, DEFAULT_REPOSITORY_FULL_NAME, extractRepositoryBinding } from './repositoryBinding';

type AnyRecord = Record<string, any>;
type Task = AnyRecord & { task_id?: string; id?: string; objective?: string; status?: string; revision?: number };
type EventRecord = AnyRecord & { event_type?: string; sequence?: number; sequence_no?: number; created_at?: string; payload?: AnyRecord };

const idOf = (task: Task) => String(task.task_id ?? task.id ?? '');
const stateOf = (task: Task) => String(task.status ?? task.state ?? 'unknown').toLowerCase().replaceAll('_', ' ');
const unwrap = (value: AnyRecord) => value?.data?.data ?? value?.data ?? value;

function Pill({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'neutral' | 'good' | 'warn' | 'bad' }) {
  const tones = { neutral: 'border-white/10 bg-white/[.04] text-slate-300', good: 'border-emerald-300/20 bg-emerald-300/[.06] text-emerald-200', warn: 'border-amber-300/20 bg-amber-300/[.06] text-amber-100', bad: 'border-rose-300/20 bg-rose-300/[.06] text-rose-200' };
  return <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[10px] font-medium ${tones[tone]}`}>{children}</span>;
}

export function EngineeringConversationPage() {
  const workspaceId = useStore(s => s.workspaceId);
  const role = useStore(s => s.operatorRole);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [detail, setDetail] = useState<AnyRecord | null>(null);
  const [events, setEvents] = useState<EventRecord[]>([]);
  const [capabilities, setCapabilities] = useState<AnyRecord | null>(null);
  const [prompt, setPrompt] = useState('');
  const [busy, setBusy] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [advanced, setAdvanced] = useState(false);
  const [repository, setRepository] = useState(DEFAULT_REPOSITORY_FULL_NAME);
  const [baseRef, setBaseRef] = useState(DEFAULT_BASE_REF);
  const [bindingBusy, setBindingBusy] = useState(false);
  const [planBusy, setPlanBusy] = useState(false);
  const [planText, setPlanText] = useState('');
  const [decisionBusy, setDecisionBusy] = useState(false);

  const canOperate = /admin|owner|operator|engineer/i.test(String(role ?? ''));

  const refresh = useCallback(async (preserve = true) => {
    setRefreshing(true);
    try {
      const [capRaw, taskRaw] = await Promise.all([
        api.getEngineeringCapabilities() as Promise<AnyRecord>,
        api.getEngineeringTasks(50) as Promise<AnyRecord>,
      ]);
      const cap = unwrap(capRaw);
      const rows = unwrap(taskRaw)?.tasks;
      const next = Array.isArray(rows) ? rows : [];
      setCapabilities(cap);
      setTasks(next);
      const current = preserve && selectedId && next.some(t => idOf(t) === selectedId) ? selectedId : idOf(next[0] || {});
      setSelectedId(current);
      if (!current) { setDetail(null); setEvents([]); }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Engineering service is unavailable through KCPG.');
    } finally { setRefreshing(false); }
  }, [selectedId]);

  const refreshDetail = useCallback(async (taskId: string) => {
    if (!taskId) return;
    try {
      const [taskRaw, eventRaw] = await Promise.all([
        api.getEngineeringTask(taskId) as Promise<AnyRecord>,
        api.getEngineeringTaskEvents(taskId, 0, 200) as Promise<AnyRecord>,
      ]);
      const task = unwrap(taskRaw);
      setDetail(task?.task ?? task);
      const list = unwrap(eventRaw)?.events;
      setEvents(Array.isArray(list) ? list : []);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Task evidence could not be refreshed.');
    }
  }, []);

  useEffect(() => { void refresh(false); }, []);
  useEffect(() => { if (selectedId) void refreshDetail(selectedId); }, [selectedId, refreshDetail]);
  useEffect(() => {
    if (!selectedId) return;
    const timer = window.setInterval(() => { void refresh(true); void refreshDetail(selectedId); }, 8000);
    return () => window.clearInterval(timer);
  }, [selectedId, refresh, refreshDetail]);

  const task = (tasks.find(t => idOf(t) === selectedId) || detail || {}) as Task;
  const currentId = idOf((detail ?? task) as Task) || selectedId;
  const taskState = stateOf(task);
  const binding = useMemo(() => extractRepositoryBinding(detail), [detail]);
  const isBound = Boolean(binding.repository_full_name || binding.base_sha);
  const revision = Number(detail?.revision ?? task?.revision);
  const planReview = detail?.evidence?.plan_review ?? task?.evidence?.plan_review;
  const needsReview = ['submitted'].includes(String(planReview?.state));
  const eventsSorted = useMemo(() => [...events].sort((a,b) => Number(a.sequence ?? a.sequence_no ?? 0) - Number(b.sequence ?? b.sequence_no ?? 0)), [events]);

  useEffect(() => {
    if (!detail) return;
    const b = extractRepositoryBinding(detail);
    if (b.repository_full_name) setRepository(b.repository_full_name);
    if (b.base_ref) setBaseRef(b.base_ref);
  }, [detail]);

  const send = async () => {
    const objective = prompt.trim();
    if (!objective || busy) return;
    setBusy(true); setError(''); setNotice('KDO is recording your request and preparing its plan…'); setPlanText('');
    try {
      const raw = await api.submitEngineeringTask({ objective, acceptance_criteria: [], idempotency_key: `kdo-chat-${Date.now()}-${Math.random().toString(36).slice(2,8)}` }) as AnyRecord;
      const created = unwrap(raw);
      const newId = String(created?.task_id ?? '');
      if (!newId) throw new Error('KDO did not return a persisted task ID. No task was confirmed.');
      setPrompt('');
      setSelectedId(newId);
      await refreshDetail(newId);

      // The configured workspace repository is bound automatically. Planning
      // starts only after the backend confirms the immutable repository pin.
      const taskRaw = unwrap(await api.getEngineeringTask(newId) as AnyRecord);
      const taskDetail = taskRaw?.task ?? taskRaw;
      const taskRevision = Number(taskDetail?.revision ?? created?.revision);
      const bindingRequest = buildRepositoryBindingPayload({
        repository_full_name: repository,
        base_ref: baseRef,
        expected_revision: taskRevision,
      });
      if (bindingRequest.ok === false) throw new Error(bindingRequest.error);
      const bindingResult = unwrap(await api.bindEngineeringTaskRepository(newId, bindingRequest.payload) as AnyRecord);
      if (String(bindingResult?.task_id ?? '') !== newId) {
        throw new Error('KDO created the task but could not verify its repository binding. Planning was not started.');
      }
      await refreshDetail(newId);

      const planResult = unwrap(await api.generateEngineeringPlan(newId) as AnyRecord);
      const steps = Array.isArray(planResult?.steps) ? planResult.steps.filter((step: unknown) => typeof step === 'string' && step.trim()) : [];
      if (steps.length < 3) throw new Error('The task and repository were recorded, but the planner did not return a valid proposal.');
      setPlanText(steps.join('\n'));
      setNotice(`KDO prepared a ${steps.length}-step proposal. It is awaiting your review; no build has started.`);
      await refresh(true);
      await refreshDetail(newId);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'KDO could not complete the request.');
    } finally { setBusy(false); }
  };

  const retryPlan = async () => {
    if (!currentId || !isBound || busy || planBusy || planText || planReview?.state) return;
    setPlanBusy(true); setError(''); setNotice('KDO is retrying plan generation for the existing task…');
    try {
      const raw = unwrap(await api.generateEngineeringPlan(currentId) as AnyRecord);
      const steps = Array.isArray(raw?.steps) ? raw.steps.filter((step: unknown) => typeof step === 'string' && step.trim()) : [];
      if (steps.length < 3) throw new Error('The planner did not return a valid proposal. The task and repository pin remain saved.');
      setPlanText(steps.join('\\n'));
      setNotice(`KDO prepared a ${steps.length}-step proposal. It is awaiting your review; no build has started.`);
      await refresh(true);
      await refreshDetail(currentId);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Plan generation failed. Your existing task and repository pin are unchanged.');
      setNotice('');
    } finally { setPlanBusy(false); }
  };

  const bind = async () => {
    if (!currentId || !Number.isInteger(revision) || revision < 1) { setError('Refresh the selected task before binding a repository.'); return; }
    const payload = buildRepositoryBindingPayload({ repository_full_name: repository, base_ref: baseRef, expected_revision: revision });
    if (payload.ok === false) { setError(payload.error); return; }
    setBindingBusy(true); setError('');
    try {
      const result = unwrap(await api.bindEngineeringTaskRepository(currentId, payload.payload) as AnyRecord);
      if (result?.task_id !== currentId) throw new Error('Repository binding response did not match the selected task.');
      setNotice(`Repository ${payload.payload.repository_full_name} pinned successfully.`);
      await refresh(true); await refreshDetail(currentId);
    } catch (e) { setError(e instanceof Error ? e.message : 'Repository binding failed.'); }
    finally { setBindingBusy(false); }
  };

  const submitPlan = async () => {
    const steps = planText.split('\n').map(s => s.trim()).filter(Boolean);
    if (!currentId || !steps.length) return;
    setPlanBusy(true); setError('');
    try {
      await api.submitEngineeringPlan(currentId, steps);
      setPlanText('');
      setNotice('Plan submitted for independent review. No execution has started.');
      await refresh(true); await refreshDetail(currentId);
    } catch (e) { setError(e instanceof Error ? e.message : 'Plan submission failed.'); }
    finally { setPlanBusy(false); }
  };

  const decide = async (decision: 'approve' | 'reject') => {
    if (!currentId || !Number.isInteger(revision) || revision < 1) return;
    setDecisionBusy(true); setError('');
    try {
      await api.decideEngineeringTask(currentId, decision, revision);
      setNotice(`Plan ${decision}d. The backend has recorded the decision.`);
      await refresh(true); await refreshDetail(currentId);
    } catch (e) { setError(e instanceof Error ? e.message : 'The review decision was not accepted.'); }
    finally { setDecisionBusy(false); }
  };

  const eventMessages = eventsSorted.map((event, index) => ({
    key: String(event.sequence ?? event.sequence_no ?? index),
    label: String(event.event_type ?? 'Engineering activity').replaceAll('_', ' '),
    message: String(event.payload?.message ?? event.payload?.objective ?? event.payload?.repository ?? event.payload?.summary ?? 'KDO recorded an engineering workflow event.'),
    time: event.created_at,
  }));

  return <main className="mx-auto flex h-[calc(100dvh-5rem)] min-h-0 w-full max-w-none flex-col gap-3 overflow-hidden px-3 py-3 sm:gap-4 sm:px-6 sm:py-4">
    <header className="flex shrink-0 flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-cyan-200/20 bg-cyan-300/[.08] text-cyan-100"><Sparkles className="h-5 w-5" /></div>
        <div><div className="text-[10px] font-mono uppercase tracking-[.2em] text-cyan-200/60">KDO / Engineering</div><h1 className="text-xl font-semibold tracking-tight text-white">What are we building today?</h1></div>
      </div>
      <div className="flex items-center gap-2"><Pill tone={capabilities?.provider_configured ? 'good' : 'warn'}>{capabilities?.provider_configured ? 'Engineering connected' : 'Connection not confirmed'}</Pill><button onClick={() => { void refresh(true); if (currentId) void refreshDetail(currentId); }} disabled={refreshing} aria-label="Refresh engineering evidence" className="rounded-xl border border-white/10 bg-white/[.03] p-2.5 text-slate-300 hover:bg-white/[.07] disabled:opacity-50"><RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} /></button></div>
    </header>

    <section className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-3xl border border-white/[.09] bg-[#080e18]/85 shadow-2xl shadow-black/20">
      <div className="flex items-center justify-between border-b border-white/[.07] px-4 py-3 sm:px-5">
        <div className="flex items-center gap-2 text-xs text-slate-300"><MessageSquare className="h-4 w-4 text-cyan-200" /> Engineering conversation</div>
        <div className="flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-emerald-300" /><span className="hidden text-[10px] text-slate-500 sm:inline">Workspace scoped</span><button onClick={() => setAdvanced(v => !v)} aria-expanded={advanced} className="rounded-lg border border-white/10 px-3 py-2 text-[10px] text-slate-300 hover:bg-white/[.05]"><ChevronDown className={`mr-1 inline h-3 w-3 transition ${advanced ? "rotate-180" : ""}`} />Technical details</button></div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain space-y-5 p-4 sm:p-6">
        {!currentId ? <div className="mx-auto flex min-h-[340px] max-w-xl flex-col items-center justify-center text-center"><div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-cyan-200/15 bg-cyan-300/[.06] text-cyan-100"><Sparkles className="h-6 w-6" /></div><h2 className="mt-5 text-lg font-semibold text-slate-100">Tell KDO what you want engineered.</h2><p className="mt-2 max-w-md text-sm leading-6 text-slate-400">Describe a feature, bug, repository inspection or testing task. KDO will create a tracked engineering request and show its verified progress here.</p><div className="mt-5 flex flex-wrap justify-center gap-2"><Pill>Natural language</Pill><Pill>Task evidence</Pill><Pill>Governed execution</Pill></div></div> :
          <div className="mx-auto w-full max-w-5xl space-y-5">
            <div className="ml-auto max-w-[92%] rounded-2xl rounded-tr-md border border-cyan-200/15 bg-cyan-300/[.07] p-4"><div className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-cyan-200/70">Your engineering request</div><p className="whitespace-pre-wrap text-sm leading-6 text-slate-100">{task.objective ?? detail?.objective ?? 'Engineering task'}</p></div>
            <div className="max-w-[96%] rounded-2xl rounded-tl-md border border-white/[.08] bg-white/[.035] p-4 sm:p-5">
              <div className="flex items-center gap-2"><Sparkles className="h-4 w-4 text-cyan-200" /><span className="text-xs font-semibold text-slate-100">KDO Engineering</span><Pill tone="good">{taskState}</Pill></div>
              <p className="mt-3 text-sm leading-6 text-slate-300">{isBound ? `Repository ${binding.repository_full_name} is pinned to an immutable revision.` : 'Your request is recorded. I need a verified repository binding before this task can proceed to planning and admission.'}</p>
              <div className="mt-4 space-y-2">
                {[
                  { label: 'Request persisted', done: Boolean(currentId) },
                  { label: 'Repository pinned', done: isBound },
                  { label: 'Plan proposal prepared', done: Boolean(planReview?.steps?.length) },
                  { label: 'Plan reviewed', done: ['approved','rejected'].includes(String(planReview?.state)) },
                ].map(item => <div key={item.label} className="flex items-center gap-2 text-xs"><CheckCircle2 className={`h-3.5 w-3.5 ${item.done ? 'text-emerald-300' : 'text-slate-600'}`} /><span className={item.done ? 'text-slate-200' : 'text-slate-500'}>{item.label}</span></div>)}
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-2"><Pill tone={isBound ? 'good' : 'warn'}>{isBound ? 'Repository verified' : 'Repository required'}</Pill><Pill>{eventsSorted.length} evidence events</Pill><Pill>{capabilities?.sandbox_execution ? 'Daytona ready' : 'Sandbox not confirmed'}</Pill></div>
            </div>
            {planText && <div className="max-w-[96%] rounded-2xl rounded-tl-md border border-violet-200/15 bg-violet-300/[.045] p-4 sm:p-5"><div className="flex items-center gap-2"><Sparkles className="h-4 w-4 text-violet-200" /><span className="text-xs font-semibold text-slate-100">KDO's proposed plan</span><Pill tone="warn">Awaiting review</Pill></div><ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-6 text-slate-300">{planText.split('\n').map((step, index) => <li key={index}>{step}</li>)}</ol><p className="mt-3 text-[10px] text-slate-500">Proposal only. Nothing has been approved or executed.</p></div>}
            {eventMessages.map(event => <div key={event.key} className="flex gap-3 text-xs text-slate-400"><div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[.03]"><Activity className="h-3.5 w-3.5" /></div><div className="min-w-0 flex-1 rounded-xl border border-white/[.06] bg-white/[.02] p-3"><div className="flex flex-wrap justify-between gap-2"><span className="font-medium capitalize text-slate-300">{event.label}</span><span className="text-[10px] text-slate-600">{event.time ? new Date(event.time).toLocaleString() : ''}</span></div><p className="mt-1 break-words leading-5">{event.message}</p></div></div>)}
          </div>
        }
      </div>

      {error && <div role="alert" className="mx-4 mb-3 rounded-xl border border-rose-300/20 bg-rose-300/[.06] p-3 text-xs leading-5 text-rose-100 sm:mx-6">{error}</div>}
      {notice && <div role="status" className="mx-4 mb-3 rounded-xl border border-emerald-300/15 bg-emerald-300/[.05] p-3 text-xs leading-5 text-emerald-100 sm:mx-6">{notice}</div>}

      <div className="shrink-0 border-t border-white/[.07] p-3 sm:p-5">
        <div className="mx-auto max-w-5xl rounded-2xl border border-white/[.12] bg-[#050a12] p-3 shadow-inner focus-within:border-cyan-200/30">
          <textarea value={prompt} onChange={e => setPrompt(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void send(); } }} rows={3} maxLength={12000} placeholder="Describe what you want KDO to build, inspect, fix or test…" className="w-full resize-none bg-transparent px-2 py-2 text-sm leading-6 text-slate-100 outline-none placeholder:text-slate-600" />
          <div className="flex items-center justify-between gap-2 px-1 pt-2"><div className="flex items-center gap-2 text-[10px] text-slate-500"><Paperclip className="h-3.5 w-3.5" />Press Enter to send · Shift+Enter for a new line</div><button onClick={() => void send()} disabled={busy || !prompt.trim()} className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-300 text-slate-950 transition hover:bg-cyan-200 disabled:cursor-not-allowed disabled:opacity-40" aria-label="Send engineering request">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowUp className="h-5 w-5" />}</button></div>
        </div>
        <p className="mx-auto mt-2 max-w-3xl text-center text-[10px] text-slate-600">KDO reports verified capabilities only. Sending creates a task; it does not silently approve, execute, merge or deploy.</p>
      </div>
    </section>

    {advanced && (
    <section className="max-h-[35dvh] shrink-0 overflow-y-auto overscroll-contain rounded-2xl border border-white/[.08] bg-[#080e18]/65">
      <div className="space-y-4 border-t border-white/[.07] p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2"><div><div className="text-xs font-semibold text-slate-200">Selected task</div><div className="mt-1 break-all font-mono text-[10px] text-slate-500">{currentId || 'No task selected'} · revision {Number.isInteger(revision) ? revision : '—'}</div></div><Pill tone={taskState.includes('approved') ? 'good' : 'warn'}>{taskState}</Pill></div>
        {tasks.length > 0 && <div className="flex flex-wrap gap-2">{tasks.map(t => <button key={idOf(t)} onClick={() => { setSelectedId(idOf(t)); setPlanText(''); }} className={`max-w-full rounded-lg border px-3 py-2 text-left text-[10px] ${idOf(t) === selectedId ? 'border-cyan-200/30 bg-cyan-300/[.07] text-cyan-100' : 'border-white/10 bg-white/[.02] text-slate-400'}`}><span className="block max-w-[220px] truncate">{t.objective ?? idOf(t)}</span><span className="mt-1 block text-slate-500">{stateOf(t)}</span></button>)}</div>}
        <div className="grid gap-3 md:grid-cols-2">
          <label className="text-xs text-slate-300">GitHub repository<input value={repository} onChange={e => setRepository(e.target.value)} disabled={isBound || bindingBusy} className="mt-2 h-10 w-full rounded-lg border border-white/10 bg-black/20 px-3 font-mono text-xs text-slate-100 disabled:opacity-50" placeholder="owner/repository" /></label>
          <label className="text-xs text-slate-300">Base branch or ref<input value={baseRef} onChange={e => setBaseRef(e.target.value)} disabled={isBound || bindingBusy} className="mt-2 h-10 w-full rounded-lg border border-white/10 bg-black/20 px-3 font-mono text-xs text-slate-100 disabled:opacity-50" placeholder="main" /></label>
        </div>
        {isBound ? <div className="text-xs text-emerald-200">Pinned: {binding.repository_full_name} · {binding.base_sha}</div> : <button onClick={() => void bind()} disabled={!currentId || !canOperate || bindingBusy || !repository.trim()} className="inline-flex h-10 items-center gap-2 rounded-xl border border-cyan-200/20 bg-cyan-300/[.08] px-4 text-xs text-cyan-100 disabled:opacity-40">{bindingBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <GitBranch className="h-4 w-4" />}Bind verified repository</button>}
        {isBound && !planText && !planReview?.state && <div className="flex flex-wrap items-center gap-3"><p className="text-xs text-slate-500">The existing task is pinned. Retry planning without creating another task.</p><button onClick={() => void retryPlan()} disabled={planBusy || busy} className="inline-flex h-9 items-center gap-2 rounded-lg border border-cyan-200/20 bg-cyan-300/[.08] px-3 text-xs text-cyan-100 disabled:opacity-40">{planBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}{planBusy ? 'Retrying plan…' : 'Retry plan generation'}</button></div>}
        {planText && <div className="rounded-xl border border-violet-200/15 p-4"><label className="text-xs font-semibold text-slate-200">Review and edit the proposed steps<textarea value={planText} onChange={e => setPlanText(e.target.value)} rows={6} className="mt-2 w-full rounded-lg border border-white/10 bg-black/20 p-3 text-xs leading-5 text-slate-200" /></label><button onClick={() => void submitPlan()} disabled={planBusy || !planText.trim()} className="mt-3 h-9 rounded-lg bg-cyan-300 px-4 text-xs font-semibold text-slate-950 disabled:opacity-40">{planBusy ? 'Submitting…' : 'Submit plan for review'}</button></div>}
        {needsReview && <div className="rounded-xl border border-amber-200/15 p-4"><div className="text-xs font-semibold text-amber-100">Independent plan review required</div><p className="mt-1 text-[10px] text-slate-400">The backend enforces reviewer identity and authorization. Review does not automatically admit a build.</p><div className="mt-3 flex gap-2"><button onClick={() => void decide('approve')} disabled={decisionBusy || !canOperate} className="h-9 rounded-lg border border-emerald-200/20 px-4 text-xs text-emerald-100 disabled:opacity-40"><CheckCircle2 className="mr-1 inline h-3.5 w-3.5" />Approve</button><button onClick={() => void decide('reject')} disabled={decisionBusy || !canOperate} className="h-9 rounded-lg border border-rose-200/20 px-4 text-xs text-rose-100 disabled:opacity-40"><XCircle className="mr-1 inline h-3.5 w-3.5" />Reject</button></div></div>}
        <div className="grid gap-3 sm:grid-cols-3"><div className="rounded-xl border border-white/[.07] p-3"><div className="text-[10px] text-slate-500">Worker heartbeat</div><Pill tone={capabilities?.worker_process_connected ? 'good' : 'warn'}>{capabilities?.worker_process_connected ? 'Live' : 'Not confirmed'}</Pill></div><div className="rounded-xl border border-white/[.07] p-3"><div className="text-[10px] text-slate-500">Daytona sandbox</div><Pill tone={capabilities?.sandbox_execution ? 'good' : 'warn'}>{capabilities?.sandbox_execution ? 'Ready' : 'Not ready'}</Pill></div><div className="rounded-xl border border-white/[.07] p-3"><div className="text-[10px] text-slate-500">Workspace</div><div className="mt-1 break-all font-mono text-[10px] text-slate-300">{workspaceId || 'Unavailable'}</div></div></div>
        <details className="rounded-xl border border-white/[.07] p-3"><summary className="cursor-pointer text-xs text-slate-300">Raw task events ({eventsSorted.length})</summary><div className="mt-3 space-y-2">{eventsSorted.map((event,index) => <pre key={index} className="overflow-auto rounded-lg bg-black/20 p-2 text-[10px] text-slate-400">{JSON.stringify(event,null,2)}</pre>)}</div></details>
      </div>
    </section>
    )}
  </main>;
}
