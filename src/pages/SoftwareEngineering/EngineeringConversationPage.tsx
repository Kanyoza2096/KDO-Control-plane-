import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUp, CheckCircle2, History, Loader2, Plus, Sparkles, X, XCircle } from 'lucide-react';
import { api } from '../../lib/apiClient';
import { useStore } from '../../store/useStore';
import { buildRepositoryBindingPayload, DEFAULT_BASE_REF, DEFAULT_REPOSITORY_FULL_NAME, extractRepositoryBinding } from './repositoryBinding';
import {
  buildConversationThread,
  classifyUserMessage,
  derivePendingDecision,
  planStepsFromPlanPayload,
  resolveRepositoryFromMessage,
  revisionOf,
  taskIdOf,
  taskStateOf,
  type ConversationMessage,
  type UserMessageIntent,
} from './conversationModel';

type AnyRecord = Record<string, any>;
type Task = AnyRecord & { task_id?: string; id?: string; objective?: string; status?: string; state?: string; revision?: number };
type EventRecord = AnyRecord & { event_type?: string; sequence?: number; sequence_no?: number; created_at?: string; payload?: AnyRecord };
type LocalMessage = { id: string; role: 'user' | 'kdo'; text: string; timestamp: string; tone?: 'neutral' | 'good' | 'warn' | 'bad' };

const unwrap = (value: AnyRecord) => value?.data?.data ?? value?.data ?? value;

const errorText = (value: unknown) => {
  const message = value instanceof Error ? value.message : String(value ?? '');
  return message.trim() || 'The engineering console did not return a usable response.';
};

const newId = (prefix: string) => `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

const formatTime = (value?: string | null) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

const formatWhen = (value?: string | null) => {
  if (!value) return 'No timestamp';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'No timestamp';
  return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
};

const stateDot = (state: string) => {
  if (/fail|reject|error|blocked|denied/.test(state)) return 'bg-rose-400';
  if (/complete|verified|approved|success|passed/.test(state)) return 'bg-emerald-400';
  if (/pending|await|review|running|queued|progress|required/.test(state)) return 'bg-amber-300';
  return 'bg-slate-600';
};

const toneText: Record<string, string> = {
  success: 'text-emerald-200',
  warning: 'text-amber-100',
  danger: 'text-rose-200',
  neutral: 'text-slate-300',
};

function KdoAvatar() {
  return <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-cyan-200/15 bg-cyan-300/[.07] text-cyan-100"><Sparkles className="h-3.5 w-3.5" /></div>;
}

function KdoBubble({ label, text, timestamp, tone = 'neutral', busy = false }: { label?: string; text: string; timestamp?: string | null; tone?: string; busy?: boolean }) {
  return <div className="flex gap-3">
    <KdoAvatar />
    <div className="min-w-0 max-w-[92%] rounded-2xl rounded-tl-md border border-white/[.08] bg-white/[.035] px-4 py-3 sm:max-w-[86%]">
      {(label || timestamp) && <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono text-[9px] uppercase tracking-[.16em] text-slate-500">{label ?? 'KDO Engineering'}</span>
        {timestamp && <span className="text-[9px] text-slate-600">{formatTime(timestamp)}</span>}
      </div>}
      <p className={`whitespace-pre-wrap break-words text-sm leading-6 ${toneText[tone] ?? toneText.neutral}`}>{text}</p>
      {busy && <div className="mt-2 flex items-center gap-2 text-[10px] text-cyan-200/80"><Loader2 className="h-3 w-3 animate-spin" />Working</div>}
    </div>
  </div>;
}

function UserBubble({ text, note }: { text: string; note?: string }) {
  return <div className="flex justify-end">
    <div className="max-w-[92%] rounded-2xl rounded-br-md border border-cyan-200/15 bg-cyan-300/[.07] px-4 py-3 sm:max-w-[86%]">
      <div className="mb-1 text-[9px] font-mono uppercase tracking-[.16em] text-cyan-200/60">You</div>
      <p className="whitespace-pre-wrap break-words text-sm leading-6 text-slate-100">{text}</p>
      {note && <p className="mt-1 text-[9px] leading-4 text-slate-500">{note}</p>}
    </div>
  </div>;
}

function HistoryList({ tasks, selectedId, loading, onSelect, onNew }: { tasks: Task[]; selectedId: string; loading: boolean; onSelect: (id: string) => void; onNew: () => void }) {
  return <>
    <div className="flex items-center justify-between px-3 py-3">
      <span className="font-mono text-[9px] uppercase tracking-[.18em] text-slate-500">Conversations</span>
      <button type="button" onClick={onNew} aria-label="New conversation" className="rounded-lg border border-white/10 bg-white/[.03] p-1.5 text-slate-400 hover:bg-white/[.07] hover:text-slate-200"><Plus className="h-3.5 w-3.5" /></button>
    </div>
    <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 pb-3">
      {loading && !tasks.length ? <div className="flex items-center gap-2 px-3 py-6 text-[11px] text-slate-500"><Loader2 className="h-3.5 w-3.5 animate-spin" />Loading conversations…</div> : tasks.length ? tasks.map((task, index) => {
        const id = taskIdOf(task);
        const active = id === selectedId;
        const state = taskStateOf(task);
        return <button key={id || `task-${index}`} type="button" onClick={() => onSelect(id)} className={`mb-1 w-full rounded-xl px-3 py-2.5 text-left transition ${active ? 'bg-cyan-300/[.08] text-cyan-50' : 'text-slate-400 hover:bg-white/[.035]'}`}>
          <div className="truncate text-xs font-medium">{String(task.objective ?? task.title ?? id ?? 'Engineering task')}</div>
          <div className="mt-1 flex items-center gap-1.5 text-[10px] text-slate-600"><span className={`h-1.5 w-1.5 rounded-full ${stateDot(state)}`} /><span className="capitalize">{state}</span><span>·</span><span>{formatWhen(task.updated_at ?? task.created_at)}</span></div>
        </button>;
      }) : <p className="px-3 py-6 text-[11px] leading-5 text-slate-600">No engineering conversations yet. Describe a request to start one.</p>}
    </div>
  </>;
}

export function EngineeringConversationPage() {
  const role = useStore(state => state.operatorRole);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const selectedIdRef = useRef('');
  const [detail, setDetail] = useState<AnyRecord | null>(null);
  const [events, setEvents] = useState<EventRecord[]>([]);
  const [prompt, setPrompt] = useState('');
  const [busy, setBusy] = useState(false);
  const [deciding, setDeciding] = useState(false);
  const [activity, setActivity] = useState('');
  const [loadingTasks, setLoadingTasks] = useState(true);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [pendingUser, setPendingUser] = useState('');
  const [draftError, setDraftError] = useState('');
  const [localMessages, setLocalMessages] = useState<Record<string, LocalMessage[]>>({});
  const [plans, setPlans] = useState<Record<string, string[]>>({});
  const [objectives, setObjectives] = useState<Record<string, string>>({});
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const stickToBottom = useRef(true);

  const canReview = /admin|owner|operator|engineer/i.test(String(role ?? ''));

  useEffect(() => { selectedIdRef.current = selectedId; }, [selectedId]);

  const refreshTasks = useCallback(async (preserve: boolean, reportError = false) => {
    try {
      const raw = await api.getEngineeringTasks(50) as AnyRecord;
      const rows = unwrap(raw)?.tasks;
      const next: Task[] = Array.isArray(rows) ? rows : [];
      setTasks(next);
      const previous = preserve ? selectedIdRef.current : '';
      const nextId = previous && next.some(task => taskIdOf(task) === previous) ? previous : taskIdOf(next[0] || {});
      const changed = nextId !== selectedIdRef.current;
      setSelectedId(nextId);
      selectedIdRef.current = nextId;
      if (!nextId || changed) { setDetail(null); setEvents([]); }
    } catch (error) {
      if (reportError) setDraftError(`I can't reach the engineering console right now: ${errorText(error)}`);
    } finally {
      setLoadingTasks(false);
    }
  }, []);

  const loadDetail = useCallback(async (taskId: string, reportError = false) => {
    if (!taskId) { setDetail(null); setEvents([]); return; }
    try {
      const [taskRaw, eventRaw] = await Promise.all([
        api.getEngineeringTask(taskId) as Promise<AnyRecord>,
        api.getEngineeringTaskEvents(taskId, 0, 200) as Promise<AnyRecord>,
      ]);
      if (selectedIdRef.current && selectedIdRef.current !== taskId) return;
      const body = unwrap(taskRaw);
      setDetail(body?.task ?? body ?? null);
      const list = unwrap(eventRaw)?.events;
      setEvents(Array.isArray(list) ? list : []);
    } catch (error) {
      if (reportError) setDraftError(`I couldn't load this conversation: ${errorText(error)}`);
    }
  }, []);

  useEffect(() => { void refreshTasks(false, true); }, [refreshTasks]);
  useEffect(() => { if (selectedId) void loadDetail(selectedId, true); }, [selectedId, loadDetail]);
  useEffect(() => {
    if (!selectedId) return;
    const timer = window.setInterval(() => {
      void refreshTasks(true, false);
      void loadDetail(selectedId, false);
    }, 8000);
    return () => window.clearInterval(timer);
  }, [selectedId, refreshTasks, loadDetail]);

  const currentTask = (tasks.find(task => taskIdOf(task) === selectedId) || detail || {}) as Task;
  const currentId = taskIdOf(detail) || taskIdOf(currentTask) || selectedId;
  const thread = useMemo(() => buildConversationThread({
    task: currentTask,
    detail,
    events,
    planSteps: currentId ? plans[currentId] : [],
  }), [currentTask, detail, events, plans, currentId]);
  const pending = thread.pending;
  const planSteps = thread.planSteps;
  const objective = thread.objective || (currentId ? objectives[currentId] : '') || pendingUser;
  const local = currentId ? (localMessages[currentId] ?? []) : [];

  const scrollToBottom = useCallback((behavior: ScrollBehavior = 'smooth') => {
    const node = scrollRef.current;
    if (node) node.scrollTo({ top: node.scrollHeight, behavior });
  }, []);

  useEffect(() => {
    stickToBottom.current = true;
    const frame = window.requestAnimationFrame(() => scrollToBottom('auto'));
    return () => window.cancelAnimationFrame(frame);
  }, [currentId, scrollToBottom]);

  useEffect(() => {
    if (stickToBottom.current) scrollToBottom();
  }, [thread.messages.length, local.length, planSteps.length, busy, activity, draftError, scrollToBottom]);

  const onScroll = () => {
    const node = scrollRef.current;
    if (!node) return;
    stickToBottom.current = node.scrollHeight - node.scrollTop - node.clientHeight < 96;
  };

  // The engineering console has no message/continuation endpoint. Local
  // transcript entries are browser-only; they are never presented as backend
  // messages or agent input.
  const appendLocal = (taskId: string, message: Omit<LocalMessage, 'id' | 'timestamp'> & { timestamp?: string }) => {
    if (!taskId) return;
    const entry: LocalMessage = { ...message, id: newId('msg'), timestamp: message.timestamp ?? new Date().toISOString() };
    setLocalMessages(previous => ({ ...previous, [taskId]: [...(previous[taskId] ?? []), entry] }));
  };

  const preparePlan = async (taskId: string): Promise<{ steps: string[]; submitted: boolean }> => {
    const raw = unwrap(await api.generateEngineeringPlan(taskId) as AnyRecord);
    const steps = planStepsFromPlanPayload(raw);
    if (!steps.length) throw new Error('The planner returned no plan proposal. No plan was saved or executed.');
    setPlans(previous => ({ ...previous, [taskId]: steps }));
    let submitted = false;
    try {
      await api.submitEngineeringPlan(taskId, steps);
      submitted = true;
    } catch (error) {
      appendLocal(taskId, { role: 'kdo', text: `I prepared a ${steps.length}-step plan, but the backend did not accept it for review: ${errorText(error)}`, tone: 'warn' });
    }
    await loadDetail(taskId, false);
    return { steps, submitted };
  };

  const startNewTask = async (request: string) => {
    setBusy(true);
    setPendingUser(request);
    setActivity('Recording your request…');
    setDraftError('');
    let createdId = '';
    let phase: 'create' | 'bind' | 'plan' = 'create';
    try {
      const raw = await api.submitEngineeringTask({ objective: request, acceptance_criteria: [], idempotency_key: newId('kdo-chat') }) as AnyRecord;
      const created = unwrap(raw);
      createdId = String(created?.task_id ?? created?.id ?? '');
      if (!createdId) throw new Error('The backend did not return a persisted task ID. No task was confirmed.');
      setObjectives(previous => ({ ...previous, [createdId]: request }));
      setSelectedId(createdId);
      selectedIdRef.current = createdId;
      setPendingUser('');
      setDetail(null);
      setEvents([]);
      await refreshTasks(true, false);
      setSelectedId(createdId);
      selectedIdRef.current = createdId;

      let taskDetail = unwrap(await api.getEngineeringTask(createdId) as AnyRecord) as AnyRecord;
      taskDetail = taskDetail?.task ?? taskDetail ?? {};
      setDetail(taskDetail);

      phase = 'bind';
      setActivity('Verifying the configured repository…');
      const built = buildRepositoryBindingPayload({
        repository_full_name: DEFAULT_REPOSITORY_FULL_NAME,
        base_ref: DEFAULT_BASE_REF,
        expected_revision: revisionOf(taskDetail, taskDetail) ?? 0,
      });
      if (built.ok === false) throw new Error(built.error);
      const bindingResult = unwrap(await api.bindEngineeringTaskRepository(createdId, built.payload) as AnyRecord) as AnyRecord;
      const boundTaskId = String(bindingResult?.task_id ?? '');
      if (boundTaskId && boundTaskId !== createdId) throw new Error('The repository binding response did not match the task.');
      await loadDetail(createdId, false);

      phase = 'plan';
      setActivity('Preparing a plan for your review…');
      await preparePlan(createdId);
    } catch (error) {
      const message = errorText(error);
      if (!createdId) {
        setDraftError(`I couldn't create the task: ${message}`);
        setPrompt(request);
      } else if (phase === 'bind') {
        appendLocal(createdId, {
          role: 'kdo',
          text: `I created task ${createdId}, but I couldn't verify the configured repository (${DEFAULT_REPOSITORY_FULL_NAME}). Reply with the repository as owner/name and I will bind it to this same task. (${message})`,
          tone: 'warn',
        });
      } else {
        appendLocal(createdId, {
          role: 'kdo',
          text: `The task and repository pin are saved, but I couldn't prepare a plan: ${message} Say "retry generating the plan" and I will try again for this same task.`,
          tone: 'bad',
        });
      }
    } finally {
      setBusy(false);
      setActivity('');
      setPendingUser('');
    }
  };

  const continueTask = async (taskId: string, request: string, intent: UserMessageIntent) => {
    appendLocal(taskId, { role: 'user', text: request });
    setBusy(true);
    try {
      const raw = unwrap(await api.getEngineeringTask(taskId) as AnyRecord) as AnyRecord;
      const fresh = (raw?.task ?? raw ?? {}) as AnyRecord;
      setDetail(fresh);
      const freshBinding = extractRepositoryBinding(fresh);
      const bound = Boolean(freshBinding.repository_full_name || freshBinding.base_sha);
      const pendingNow = derivePendingDecision(fresh, fresh, plans[taskId]);
      const freshRevision = revisionOf(fresh, fresh);

      if (!bound) {
        const repository = resolveRepositoryFromMessage(request);
        if (!repository) {
          appendLocal(taskId, {
            role: 'kdo',
            text: 'This task is not bound to a repository yet. Reply with the repository as owner/name (for example Kanyoza2096/react-native_calculator) and I will pin it to this task before planning.',
            tone: 'warn',
          });
          return;
        }
        setActivity(`Pinning ${repository} to this task…`);
        const built = buildRepositoryBindingPayload({
          repository_full_name: repository,
          base_ref: DEFAULT_BASE_REF,
          expected_revision: freshRevision ?? 0,
        });
        if (built.ok === false) throw new Error(built.error);
        const result = unwrap(await api.bindEngineeringTaskRepository(taskId, built.payload) as AnyRecord) as AnyRecord;
        const boundTaskId = String(result?.task_id ?? '');
        if (boundTaskId && boundTaskId !== taskId) throw new Error('The repository binding response did not match this task.');
        await loadDetail(taskId, false);
        if (pendingNow.pending || pendingNow.reviewPending) {
          appendLocal(taskId, { role: 'kdo', text: 'A decision is already pending for this task. Use Approve or Reject in the plan above.', tone: 'warn' });
          return;
        }
        setActivity('Preparing a plan for your review…');
        await preparePlan(taskId);
        return;
      }

      if (pendingNow.pending || pendingNow.reviewPending) {
        appendLocal(taskId, {
          role: 'kdo',
          text: 'A plan is already waiting for your decision. Use Approve or Reject in the plan above. I will not generate a duplicate plan for this task.',
          tone: 'warn',
        });
        return;
      }

      if (intent === 'retry-plan') {
        setActivity('Preparing a fresh plan for the same task…');
        await preparePlan(taskId);
        return;
      }

      appendLocal(taskId, {
        role: 'kdo',
        text: `I recorded this message in this browser conversation only; it was not sent to the backend or an agent. The engineering console has no endpoint to amend a task objective or send a follow-up message for an existing task, so the task itself is unchanged. Say "retry generating the plan" if you want me to ask the planner for a fresh plan for this same task.`,
        tone: 'neutral',
      });
    } catch (error) {
      appendLocal(taskId, { role: 'kdo', text: `I couldn't continue task ${taskId}: ${errorText(error)}`, tone: 'bad' });
    } finally {
      setBusy(false);
      setActivity('');
    }
  };

  const send = async () => {
    const request = prompt.trim();
    if (!request || busy) return;
    setPrompt('');
    setDraftError('');
    const intent = classifyUserMessage(request, { hasActiveTask: Boolean(currentId) });
    if (intent === 'new-task') {
      await startNewTask(request);
      return;
    }
    if (!currentId) return;
    await continueTask(currentId, request, intent);
  };

  const decide = async (decision: 'approve' | 'reject') => {
    if (!currentId || !pending.pending || !pending.revision || deciding) return;
    setDeciding(true);
    try {
      await api.decideEngineeringTask(currentId, decision, pending.revision);
      appendLocal(currentId, {
        role: 'kdo',
        text: decision === 'approve'
          ? 'Approval recorded by the backend. Execution remains governed and isolated; this conversation has not started a build, merge or deployment.'
          : 'Rejection recorded by the backend. This conversation will not start a build from this decision.',
        tone: decision === 'approve' ? 'good' : 'warn',
      });
      await loadDetail(currentId, false);
      await refreshTasks(true, false);
    } catch (error) {
      appendLocal(currentId, { role: 'kdo', text: `The ${decision} decision was not accepted: ${errorText(error)}`, tone: 'bad' });
    } finally {
      setDeciding(false);
    }
  };

  const selectTask = (taskId: string) => {
    if (!taskId || busy) return;
    setSelectedId(taskId);
    selectedIdRef.current = taskId;
    setDetail(null);
    setEvents([]);
    setHistoryOpen(false);
    setDraftError('');
    setActivity('');
  };

  const newConversation = () => {
    if (busy) return;
    setSelectedId('');
    selectedIdRef.current = '';
    setDetail(null);
    setEvents([]);
    setPrompt('');
    setActivity('');
    setDraftError('');
    setHistoryOpen(false);
    window.requestAnimationFrame(() => textareaRef.current?.focus());
  };

  const planStatus = pending.pending
    ? 'Awaiting your decision'
    : /approved/.test(pending.state ?? '')
      ? 'Approved'
      : /rejected/.test(pending.state ?? '')
        ? 'Rejected'
        : /closed|cancelled|canceled|expired|superseded|withdrawn/.test(pending.state ?? '')
          ? 'Closed'
          : /submitted|awaiting|pending review|needs review|decision/.test(pending.state ?? '')
            ? 'Awaiting review'
            : /complete|verified|success/.test(pending.state ?? '')
              ? 'Completed'
              : 'Proposed';

  const showWelcome = !loadingTasks && !currentId && !pendingUser && !busy;

  return <main className="relative mx-auto flex h-[calc(100dvh-5rem)] min-h-0 w-full max-w-none overflow-hidden bg-[#050a12]">
    <aside className="hidden w-64 shrink-0 flex-col border-r border-white/[.07] bg-[#070c15] lg:flex">
      <HistoryList tasks={tasks} selectedId={currentId} loading={loadingTasks} onSelect={selectTask} onNew={newConversation} />
    </aside>

    <section className="relative flex min-h-0 min-w-0 flex-1 flex-col">
      <header className="flex shrink-0 items-center justify-between gap-3 border-b border-white/[.07] px-4 py-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-cyan-200/20 bg-cyan-300/[.08] text-cyan-100"><Sparkles className="h-4 w-4" /></div>
          <div className="min-w-0">
            <div className="font-mono text-[9px] uppercase tracking-[.2em] text-cyan-200/60">KDO / Engineering</div>
            <h1 className="truncate text-base font-semibold tracking-tight text-white sm:text-lg">What are we building today?</h1>
            {currentId && <div className="mt-0.5 truncate font-mono text-[9px] text-slate-600">{currentId}</div>}
          </div>
        </div>
        <button type="button" onClick={() => setHistoryOpen(open => !open)} aria-label="Conversation history" aria-expanded={historyOpen} className="rounded-xl border border-white/10 bg-white/[.03] p-2.5 text-slate-300 hover:bg-white/[.07] lg:hidden">
          {historyOpen ? <X className="h-4 w-4" /> : <History className="h-4 w-4" />}
        </button>
      </header>

      <div ref={scrollRef} onScroll={onScroll} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-4 sm:px-6 sm:py-6">
        <div className="mx-auto w-full max-w-3xl space-y-4">
          {loadingTasks && !currentId && !tasks.length && <div className="flex min-h-[30dvh] items-center justify-center gap-2 text-xs text-slate-500"><Loader2 className="h-4 w-4 animate-spin" />Loading conversations…</div>}

          {showWelcome && <div className="mx-auto flex min-h-[45dvh] max-w-lg flex-col items-center justify-center text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-cyan-200/15 bg-cyan-300/[.06] text-cyan-100"><Sparkles className="h-6 w-6" /></div>
            <h2 className="mt-5 text-lg font-semibold text-slate-100">Tell KDO what you want engineered.</h2>
            <p className="mt-2 text-sm leading-6 text-slate-400">Describe a feature, bug, repository inspection or testing task. KDO will create a tracked request, pin the configured repository and bring its plan back here for your decision.</p>
            <p className="mt-4 text-[11px] leading-5 text-slate-600">For example: “Fix the calculator history bug, add regression tests, and explain the root cause.”</p>
          </div>}

          {objective && <UserBubble text={objective} />}

          {thread.messages.map((message: ConversationMessage) => <KdoBubble key={message.id} label={message.label} text={message.text} timestamp={message.timestamp} tone={message.tone} />)}

          {planSteps.length > 0 && <div className="flex gap-3">
            <KdoAvatar />
            <div className="min-w-0 max-w-[92%] rounded-2xl rounded-tl-md border border-violet-200/15 bg-violet-300/[.045] px-4 py-3 sm:max-w-[86%]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2"><Sparkles className="h-4 w-4 text-violet-200" /><span className="text-xs font-semibold text-slate-100">Proposed plan</span></div>
                <span className={`rounded-full border px-2 py-0.5 text-[9px] font-mono uppercase tracking-wide ${pending.pending ? 'border-amber-300/25 bg-amber-300/[.06] text-amber-100' : 'border-white/10 bg-white/[.03] text-slate-400'}`}>{planStatus}</span>
              </div>
              <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-6 text-slate-300">{planSteps.map((step, index) => <li key={`${index}-${step}`}>{step}</li>)}</ol>
              <p className="mt-3 text-[10px] leading-5 text-slate-500">Approval and execution are separate governed backend actions. This conversation does not start them.</p>
              {pending.pending && <div className="mt-4 flex flex-wrap items-center gap-2">
                <button type="button" onClick={() => void decide('approve')} disabled={deciding || !canReview || !pending.revision} className="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-emerald-300/20 bg-emerald-300/[.06] px-4 text-xs text-emerald-100 disabled:cursor-not-allowed disabled:opacity-40">
                  {deciding ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}Approve
                </button>
                <button type="button" onClick={() => void decide('reject')} disabled={deciding || !canReview || !pending.revision} className="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-rose-300/20 bg-rose-300/[.05] px-4 text-xs text-rose-100 disabled:cursor-not-allowed disabled:opacity-40">
                  {deciding ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <XCircle className="h-3.5 w-3.5" />}Reject
                </button>
                {!canReview && <span className="text-[10px] leading-5 text-slate-500">Your session role cannot decide. The backend still enforces reviewer authorization.</span>}
              </div>}
              {pending.reviewPending && !pending.pending && <p className="mt-3 text-[10px] leading-5 text-amber-100/80">The backend reports a plan review, but the task revision or reviewable plan evidence is not available yet. I will not send a decision until both are confirmed.</p>}
            </div>
          </div>}

          {local.map(message => message.role === 'user'
            ? <UserBubble key={message.id} text={message.text} note="Recorded in this browser only — not sent to the backend or an agent." />
            : <KdoBubble key={message.id} label="KDO Engineering" text={message.text} timestamp={message.timestamp} tone={message.tone} />)}

          {pendingUser && <UserBubble text={pendingUser} />}

          {busy && activity && <KdoBubble label="Working" text={activity} tone="neutral" busy />}

          {draftError && <KdoBubble label="KDO Engineering" text={draftError} tone="bad" />}
        </div>
      </div>

      <div className="shrink-0 border-t border-white/[.07] bg-[#050a12] px-3 py-3 sm:px-6 sm:py-4">
        <div className="mx-auto w-full max-w-3xl">
          <div className="rounded-2xl border border-white/[.12] bg-[#070d17] p-2 shadow-inner focus-within:border-cyan-200/30">
            <textarea ref={textareaRef} value={prompt} onChange={event => setPrompt(event.target.value)} onKeyDown={event => { if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); void send(); } }} rows={1} maxLength={12000} aria-label="Message KDO Engineering" placeholder="Describe what you want KDO to build, inspect, fix or test…" className="max-h-40 min-h-[44px] w-full resize-none bg-transparent px-2 py-2 text-sm leading-6 text-slate-100 outline-none placeholder:text-slate-600" />
            <div className="flex items-center justify-between gap-2 px-1 pt-1">
              <span className="text-[10px] text-slate-600">Press Enter to send · Shift+Enter for a new line</span>
              <button type="button" onClick={() => void send()} disabled={busy || !prompt.trim()} aria-label="Send message" className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-300 text-slate-950 transition hover:bg-cyan-200 disabled:cursor-not-allowed disabled:opacity-40">
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowUp className="h-5 w-5" />}
              </button>
            </div>
          </div>
          <p className="mt-2 text-center text-[10px] leading-5 text-slate-600">KDO reports only what the backend returns and does not simulate runtime activity. Sending a message does not approve, build, merge or deploy; governed actions require the backend and, when reported, your explicit decision.</p>
          <p className="mt-1 text-center text-[10px] leading-5 text-slate-600">Follow-up notes stay in this browser conversation; the engineering console has no backend message route. Use “retry generating the plan” to re-plan the existing task.</p>
        </div>
      </div>

      {historyOpen && <div className="absolute inset-0 z-20 flex lg:hidden">
        <button type="button" aria-label="Close conversation history" onClick={() => setHistoryOpen(false)} className="absolute inset-0 bg-black/60" />
        <div className="relative z-10 flex h-full w-[82%] max-w-xs flex-col border-r border-white/[.08] bg-[#070c15] shadow-2xl">
          <HistoryList tasks={tasks} selectedId={currentId} loading={loadingTasks} onSelect={selectTask} onNew={newConversation} />
        </div>
      </div>}
    </section>
  </main>;
}
