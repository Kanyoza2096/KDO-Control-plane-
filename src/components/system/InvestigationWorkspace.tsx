import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Activity, AlertTriangle, BarChart3, CheckCircle2, ChevronRight, Command,
  FileSearch, GitBranch, History, ListChecks, PanelTopClose, Radio, Search,
  ShieldCheck, TerminalSquare, X,
} from 'lucide-react';
import { useStore } from '../../store/useStore';
import { useInvestigationWorkspaceStore, type InvestigationTab, type InvestigationTarget } from '../../store/useInvestigationWorkspaceStore';
import { Badge } from '../ui/Badge';
import { StructuredRecord } from '../ui/StructuredRecord';
import { EvidenceChainGraph } from './EvidenceChainGraph';
import { cn } from '../../lib/utils';
import api from '../../lib/apiClient';

const TABS: Array<{ id: InvestigationTab; label: string; icon: typeof Activity }> = [
  { id: 'overview', label: 'Overview', icon: PanelTopClose },
  { id: 'timeline', label: 'Timeline', icon: History },
  { id: 'evidence', label: 'Evidence', icon: FileSearch },
  { id: 'cause', label: 'Cause', icon: ListChecks },
  { id: 'execution', label: 'Execution', icon: Command },
  { id: 'verification', label: 'Verification', icon: CheckCircle2 },
  { id: 'metrics', label: 'Metrics', icon: BarChart3 },
  { id: 'logs', label: 'Logs', icon: TerminalSquare },
  { id: 'traces', label: 'Traces', icon: GitBranch },
  { id: 'decisions', label: 'Decisions', icon: ListChecks },
  { id: 'commands', label: 'Commands', icon: Command },
];

function formatTime(value?: string | null) {
  if (!value) return 'UNKNOWN';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'UNKNOWN';
  return date.toLocaleString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

function formatObservationAge(value?: string | null) {
  if (!value) return 'age unknown';
  const timestamp = Date.parse(value);
  if (!Number.isFinite(timestamp)) return 'age unknown';
  const ageMs = Date.now() - timestamp;
  if (ageMs < 0) return 'clock skew / future timestamp';
  if (ageMs < 1_000) return 'just now';
  if (ageMs < 60_000) return `${Math.floor(ageMs / 1_000)}s old`;
  if (ageMs < 3_600_000) return `${Math.floor(ageMs / 60_000)}m old`;
  return `${Math.floor(ageMs / 3_600_000)}h old`;
}

export function InvestigationWorkspace() {
  const { open, target, tab, setTab, closeInvestigation } = useInvestigationWorkspaceStore();
  const incidents = useStore((s) => s.incidents);
  const workflows = useStore((s) => s.workflows);
  const activities = useStore((s) => s.activities);
  const lastCommand = useStore((s) => s.lastCommand);
  const activeProposal = useStore((s) => s.activeProposal);
  const live = useStore((s) => s.isUsingLiveBackendData);
  const wsConnected = useStore((s) => s.wsConnected);
  const lastSyncAt = useStore((s) => s.lastSyncAt);
  const panelRef = useRef<HTMLDivElement>(null);
  const [transaction, setTransaction] = useState<any>(null);
  const [transactionState, setTransactionState] = useState<'idle' | 'loading' | 'loaded' | 'error'>('idle');
  const [linkedEvents, setLinkedEvents] = useState<any[]>([]);
  const [eventsState, setEventsState] = useState<'idle' | 'loading' | 'loaded' | 'error'>('idle');
  const [decision, setDecision] = useState<any>(null);
  const [decisionState, setDecisionState] = useState<'idle' | 'loading' | 'loaded' | 'error'>('idle');
  const [decisionEvidence, setDecisionEvidence] = useState<any>(null);
  const [causalInvestigation, setCausalInvestigation] = useState<any>(null);
  const [causalState, setCausalState] = useState<'idle' | 'loading' | 'loaded' | 'error'>('idle');
  const [refreshNonce, setRefreshNonce] = useState(0);
  const [lastEvidenceRefresh, setLastEvidenceRefresh] = useState<string | null>(null);
  const [clockTick, setClockTick] = useState(0);

  useEffect(() => {
    let cancelled = false;
    if (!open || !target?.commandId || !target?.transactionId) {
      setTransaction(null);
      setTransactionState('idle');
      return;
    }
    setTransactionState('loading');
    api.getCommandTransaction(target.commandId, target.transactionId)
      .then((result) => {
        if (cancelled) return;
        const tx = result?.transaction ?? result?.data?.transaction ?? null;
        setTransaction(tx);
        setTransactionState(tx ? 'loaded' : 'error');
        setLastEvidenceRefresh(new Date().toISOString());
      })
      .catch(() => { if (!cancelled) { setTransaction(null); setTransactionState('error'); } });
    return () => { cancelled = true; };
  }, [open, target?.commandId, target?.transactionId, refreshNonce]);

  useEffect(() => {
    let cancelled = false;
    if (!open || (!target?.eventId && !target?.commandId && !target?.transactionId && !target?.correlationId)) {
      setLinkedEvents([]);
      setEventsState('idle');
      return;
    }
    setEventsState('loading');
    api.getEvents()
      .then((result) => {
        if (cancelled) return;
        const data = result?.events ?? result?.items ?? result?.records ?? result?.recent ?? result?.data ?? result;
        const rows = Array.isArray(data) ? data : [];
        const matches = rows.filter((row: any) => {
          if (!row || typeof row !== 'object') return false;
          const commandId = String(row.commandId ?? row.command_id ?? '');
          const transactionId = String(row.transactionId ?? row.transaction_id ?? '');
          const eventId = String(row.id ?? row.event_id ?? '');
          const correlationId = String(row.correlationId ?? row.correlation_id ?? '');
          const transactionCorrelationId = String(transaction?.correlationId ?? transaction?.correlation_id ?? '');
          return (target.eventId && eventId === target.eventId) ||
            (target.commandId && commandId === target.commandId) ||
            (target.transactionId && transactionId === target.transactionId) ||
            (target.correlationId && correlationId === target.correlationId) ||
            (transactionCorrelationId && correlationId === transactionCorrelationId);
        });
        setLinkedEvents(matches.slice(0, 50));
        setEventsState('loaded');
        setLastEvidenceRefresh(new Date().toISOString());
      })
      .catch(() => { if (!cancelled) { setLinkedEvents([]); setEventsState('error'); } });
    return () => { cancelled = true; };
  }, [open, target?.eventId, target?.commandId, target?.transactionId, target?.correlationId, transaction?.correlationId, refreshNonce]);

  useEffect(() => {
    let cancelled = false;
    const linkedDecisionId = target?.decisionId ?? transaction?.decisionId ?? transaction?.decision_id;
    if (!open || !linkedDecisionId) {
      setDecision(null);
      setDecisionEvidence(null);
      setDecisionState('idle');
      return;
    }
    setDecisionState('loading');
    Promise.all([
      api.getCouncilDecision(String(linkedDecisionId)),
      api.getDecisionExecutionEvidence(String(linkedDecisionId)),
    ])
      .then(([decisionResult, evidenceResult]) => {
        if (cancelled) return;
        const value = decisionResult?.decision ?? decisionResult?.data?.decision ?? decisionResult?.data ?? null;
        setDecision(value);
        setDecisionEvidence(evidenceResult?.data ?? evidenceResult ?? null);
        setDecisionState(value ? 'loaded' : 'error');
        setLastEvidenceRefresh(new Date().toISOString());
      })
      .catch(() => { if (!cancelled) { setDecision(null); setDecisionEvidence(null); setDecisionState('error'); } });
    return () => { cancelled = true; };
  }, [open, target?.decisionId, transaction?.decisionId, transaction?.decision_id, refreshNonce]);

  useEffect(() => {
    let cancelled = false;
    const correlationId = target?.correlationId ?? transaction?.correlationId ?? transaction?.correlation_id ?? null;
    if (!open || !correlationId) {
      setCausalInvestigation(null);
      setCausalState('idle');
      return;
    }
    setCausalState('loading');
    api.getCausalInvestigation(String(correlationId), 100)
      .then((result) => {
        if (cancelled) return;
        setCausalInvestigation(result?.data ?? result ?? null);
        setCausalState(result ? 'loaded' : 'error');
        setLastEvidenceRefresh(new Date().toISOString());
      })
      .catch(() => { if (!cancelled) { setCausalInvestigation(null); setCausalState('error'); } });
    return () => { cancelled = true; };
  }, [open, target?.correlationId, transaction?.correlationId, transaction?.correlation_id, refreshNonce]);

  const incident = useMemo(
    () => target?.kind === 'incident' ? incidents.find((item) => item.id === target.id) ?? null : null,
    [incidents, target],
  );

  const commandAuthority = useStore((s) => s.authorityState.commandAuthority);
  const operationalPosture = useStore((s) => s.authorityState.operationalPosture);
  const evidenceAgeMs = lastEvidenceRefresh ? Math.max(0, Date.now() - new Date(lastEvidenceRefresh).getTime()) : null;
  void clockTick;
  const fetchRecent = evidenceAgeMs !== null && evidenceAgeMs <= 30_000;
  const observedAt = target?.evidence?.observedAt;
  const observedAgeMs = observedAt ? Date.now() - Date.parse(observedAt) : Number.NaN;
  const observationFreshness = !Number.isFinite(observedAgeMs) || observedAgeMs < 0
    ? 'UNKNOWN'
    : observedAgeMs <= 20_000 ? 'FRESH' : observedAgeMs <= 60_000 ? 'AGING' : 'STALE';

  useEffect(() => {
    if (!open) return;
    const timer = window.setInterval(() => setRefreshNonce((value) => value + 1), 15_000);
    return () => window.clearInterval(timer);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const timer = window.setInterval(() => setClockTick((value) => value + 1), 5_000);
    return () => window.clearInterval(timer);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    panelRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeInvestigation();
      if ((event.ctrlKey || event.metaKey) && event.shiftKey && event.key.toLowerCase() === 'e') {
        event.preventDefault();
        closeInvestigation();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, closeInvestigation]);

  return (
    <AnimatePresence>
      {open && target && (
        <>
          <motion.button
            type="button"
            aria-label="Close investigation workspace"
            className="fixed inset-0 z-[60] bg-black/70 backdrop-blur-sm"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={closeInvestigation}
          />
          <motion.section
            ref={panelRef}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-label="Investigation workspace"
            initial={{ opacity: 0, y: 18, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.99 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="fixed inset-2 z-[61] flex min-h-0 flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#070a11]/98 shadow-2xl outline-none md:inset-6 lg:inset-8"
          >
            <header className="flex min-h-[68px] items-center gap-3 border-b border-white/10 px-4 md:px-6">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-cyan-500/20 bg-cyan-500/10">
                <Search className="h-5 w-5 text-cyan-300" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-slate-500">Investigation workspace</p>
                  <Badge variant={live ? 'emerald' : 'amber'} size="sm" liveDot>{live ? 'LIVE' : 'UNKNOWN'}</Badge>
                </div>
                <h2 className="truncate text-base font-semibold text-white md:text-lg">{target.label}</h2>
              </div>
              <div className="hidden items-center gap-3 md:flex">
                <Signal label="Realtime" value={wsConnected ? 'CONNECTED' : 'OFFLINE'} good={wsConnected} />
                <Signal label="Fetch" value={lastEvidenceRefresh ? (fetchRecent ? 'RECENT' : 'AGING') : 'NO SAMPLE'} good={fetchRecent} />
                <Signal label="Observation" value={observationFreshness} good={observationFreshness === 'FRESH'} />
                <Signal label="Sync" value={lastSyncAt ? formatTime(lastSyncAt) : 'NO SAMPLE'} good={Boolean(lastSyncAt)} />
              </div>
              <button type="button" onClick={() => setRefreshNonce((value) => value + 1)} className="hidden h-10 shrink-0 items-center rounded-lg border border-white/10 px-3 font-mono text-[9px] uppercase tracking-[0.12em] text-slate-400 hover:bg-white/5 hover:text-white md:flex" aria-label="Refresh investigation evidence">Refresh evidence</button>
              <button type="button" onClick={closeInvestigation} aria-label="Close investigation workspace" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-slate-400 hover:bg-white/5 hover:text-white focus-visible:outline-none">
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </header>

            <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
              <nav className="flex shrink-0 overflow-x-auto border-b border-white/10 bg-black/10 p-2 lg:w-48 lg:flex-col lg:overflow-y-auto lg:border-b-0 lg:border-r" aria-label="Investigation sections">
                {TABS.map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setTab(id)}
                    aria-current={tab === id ? 'page' : undefined}
                    className={cn('flex min-h-10 shrink-0 items-center gap-2 rounded-lg px-3 text-left text-xs transition lg:w-full', tab === id ? 'bg-cyan-500/10 text-cyan-200 ring-1 ring-inset ring-cyan-500/15' : 'text-slate-500 hover:bg-white/5 hover:text-slate-200')}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{label}</span>
                    {tab === id && <ChevronRight className="ml-auto hidden h-3.5 w-3.5 lg:block" aria-hidden="true" />}
                  </button>
                ))}
              </nav>

              <main className="min-h-0 flex-1 overflow-y-auto p-4 md:p-6">
                {tab === 'overview' && <Overview target={target} incident={incident} live={live} activities={activities.length} workflows={workflows.length} lastCommand={lastCommand} activeProposal={Boolean(activeProposal)} commandAuthority={commandAuthority} operationalPosture={operationalPosture} fetchRecent={fetchRecent} observationFreshness={observationFreshness} />}
                {tab === 'timeline' && <TimelinePanel target={target} transaction={transaction} transactionState={transactionState} linkedEvents={linkedEvents} />}
                {tab === 'evidence' && <EvidencePanel target={target} />}
                {tab === 'metrics' && <UnknownPanel title="Metrics" description="No investigation-scoped metric series has been supplied by the current frontend contract." icon={BarChart3} />}
                {tab === 'logs' && <UnknownPanel title="Logs" description="No investigation-scoped log stream is available in the current frontend state." icon={TerminalSquare} />}
                {tab === 'traces' && <UnknownPanel title="Traces" description="No trace spans are currently attached to this investigation context." icon={GitBranch} />}
                {tab === 'cause' && <CausePanel target={target} transaction={transaction} decision={decision} decisionEvidence={decisionEvidence} decisionState={decisionState} linkedEvents={linkedEvents} eventsState={eventsState} causalInvestigation={causalInvestigation} causalState={causalState} />}
                {tab === 'execution' && <ExecutionPanel target={target} lastCommand={lastCommand} transaction={transaction} transactionState={transactionState} />}
                {tab === 'verification' && <VerificationPanel target={target} transaction={transaction} transactionState={transactionState} />}
                {tab === 'decisions' && <CausePanel target={target} transaction={transaction} decision={decision} decisionEvidence={decisionEvidence} decisionState={decisionState} linkedEvents={linkedEvents} eventsState={eventsState} causalInvestigation={causalInvestigation} causalState={causalState} />}
                {tab === 'commands' && <CommandEvidence lastCommand={lastCommand} />}
              </main>
            </div>
          </motion.section>
        </>
      )}
    </AnimatePresence>
  );
}

function Overview({ target, incident, live, activities, workflows, lastCommand, activeProposal, commandAuthority, operationalPosture, fetchRecent, observationFreshness }: { target: InvestigationTarget; incident: ReturnType<typeof useStore.getState>['incidents'][number] | null; live: boolean; activities: number; workflows: number; lastCommand: ReturnType<typeof useStore.getState>['lastCommand']; activeProposal: boolean; commandAuthority: string; operationalPosture: string; fetchRecent: boolean; observationFreshness: string }) {
  const severity = incident?.severity ?? null;
  const severityVariant = severity === 'critical' || severity === 'high' ? 'rose' : severity === 'medium' ? 'amber' : 'cyan';
  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <section className="rounded-2xl border border-white/10 bg-white/[0.025] p-5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="cyan" size="sm">{target.kind.toUpperCase()}</Badge>
            {severity && <Badge variant={severityVariant} size="sm">{severity.toUpperCase()}</Badge>}
            <Badge variant={live ? 'emerald' : 'amber'} size="sm" liveDot>{live ? 'AUTHORITATIVE OBSERVATION' : 'NO AUTHORITATIVE OBSERVATION'}</Badge>
          </div>
          <h3 className="mt-4 text-xl font-semibold text-white">Investigation scope</h3>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-400">This workspace keeps context, evidence, and operational state together. It only renders observations already present in the frontend contract.</p>
          <div className="mt-5 grid gap-2 sm:grid-cols-3">
            <Fact label="Target ID" value={target.id ?? 'NOT SUPPLIED'} />
            <Fact label="Status" value={incident?.status?.toUpperCase() ?? 'UNKNOWN'} />
            <Fact label="Detected" value={incident ? formatTime(incident.detectedAt) : 'UNKNOWN'} />
          </div>
        </section>
        <section className="rounded-2xl border border-white/10 bg-white/[0.025] p-5">
          <div className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-cyan-300" aria-hidden="true" /><h3 className="text-sm font-semibold text-white">Operator evidence</h3></div>
          <div className="mt-4 space-y-2">
            <Fact label="Activities loaded" value={String(activities)} />
            <Fact label="Workflows loaded" value={String(workflows)} />
            <Fact label="Active proposal" value={activeProposal ? 'OBSERVED' : 'NONE OBSERVED'} />
            <Fact label="Latest command" value={lastCommand?.id ?? 'NONE OBSERVED'} />
          </div>
        </section>
      </div>
      <section className="grid gap-4 md:grid-cols-3">
        <Fact label="Command authority" value={commandAuthority || 'UNAUTHORIZED'} />
        <Fact label="Operational posture" value={operationalPosture || 'UNKNOWN'} />
        <Fact label="Fetch freshness" value={fetchRecent ? 'RECENT FETCH' : 'AGING / UNKNOWN FETCH'} />
        <Fact label="Observation freshness" value={observationFreshness} />
      </section>
      <section className="rounded-2xl border border-dashed border-white/10 bg-black/10 p-5">
        <div className="flex items-start gap-3">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
          <div><h3 className="text-sm font-semibold text-white">Evidence discipline</h3><p className="mt-1 text-xs leading-5 text-slate-500">A missing investigation artifact is shown as unknown rather than replaced with synthetic charts, timestamps, health scores, or inferred events.</p></div>
        </div>
      </section>
    </div>
  );
}


function EvidencePanel({ target }: { target: InvestigationTarget }) {
  const evidence = target.evidence;
  if (!evidence) return <UnknownPanel title="Evidence" description="No target-scoped evidence was supplied by the current backend contract." icon={FileSearch} />;
  const facts = evidence.facts ?? [];
  return <div className="mx-auto max-w-5xl space-y-5">
    <section className="rounded-2xl border border-white/10 bg-white/[0.025] p-5">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="cyan" size="sm">SOURCE</Badge><Badge variant="amber" size="sm">{evidence.state ?? 'UNKNOWN'}</Badge>
        {evidence.status != null && <Badge variant="default" size="sm">HTTP {String(evidence.status)}</Badge>}
      </div>
      <h3 className="mt-4 text-lg font-semibold text-white">Authoritative evidence</h3>
      <p className="mt-2 text-sm text-slate-400">{evidence.summary ?? 'The target supplied backend evidence without a summary.'}</p>
      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Fact label="Source" value={evidence.source ?? 'UNKNOWN'} />
        <Fact label="Observed" value={evidence.observedAt ? `${formatTime(evidence.observedAt)} (${formatObservationAge(evidence.observedAt)})` : 'UNKNOWN'} />
        <Fact label="Latency" value={typeof evidence.latencyMs === 'number' ? `${evidence.latencyMs} ms` : 'UNKNOWN'} />
        <Fact label="Status" value={evidence.status != null ? String(evidence.status) : 'UNKNOWN'} />
      </div>
    </section>
    {facts.length > 0 && <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{facts.map((fact) => <Fact key={fact.label} label={fact.label} value={fact.value} />)}</section>}
  </div>;
}

function TimelinePanel({ target, transaction, transactionState, linkedEvents }: { target: InvestigationTarget; transaction?: any; transactionState: 'idle' | 'loading' | 'loaded' | 'error'; linkedEvents: any[] }) {
  if (!transaction) return <UnknownPanel title="Timeline" description={transactionState === 'error' ? 'A durable transaction could not be recovered for this target.' : `No target-linked transaction evidence is available for ${target.label}.`} icon={History} />;
  const entries = [
    ['created', transaction.createdAt],
    ['updated', transaction.updatedAt],
    ['verification deadline', transaction.verificationDeadline],
    ['verification observed', transaction.verification?.verifiedAt],
    ...linkedEvents.map((event: any, index: number) => [
      `event ${index + 1} · ${String(event.type ?? event.event_type ?? event.name ?? 'OBSERVED')}`,
      event.timestamp ?? event.created_at ?? event.occurredAt ?? event.observedAt,
    ]),
  ].filter(([, value]) => value);
  return <section className="mx-auto max-w-4xl rounded-2xl border border-white/10 bg-white/[0.025] p-5"><div className="flex items-center gap-2"><History className="h-4 w-4 text-cyan-300" /><h3 className="text-sm font-semibold text-white">Durable transaction timeline</h3></div><div className="mt-5 space-y-3">{entries.map(([label, value]) => <div key={label} className="flex items-center gap-4 rounded-xl border border-white/5 bg-black/20 p-3"><span className="w-36 font-mono text-[9px] uppercase tracking-[0.12em] text-slate-600">{label}</span><span className="font-mono text-xs text-slate-300">{formatTime(String(value))}</span></div>)}</div></section>;
}

function CausePanel({ target, transaction, decision, decisionEvidence, decisionState, linkedEvents, eventsState, causalInvestigation, causalState }: { target: InvestigationTarget; transaction?: any; decision?: any; decisionEvidence?: any; decisionState: 'idle' | 'loading' | 'loaded' | 'error'; linkedEvents: any[]; eventsState: 'idle' | 'loading' | 'loaded' | 'error'; causalInvestigation?: any; causalState: 'idle' | 'loading' | 'loaded' | 'error' }) {
  const hasDecision = Boolean(decision);
  const hasCorrelation = linkedEvents.length > 0;
  const authoritativeEvents = Array.isArray(causalInvestigation?.events) ? causalInvestigation.events : linkedEvents;
  const evidenceState = String(causalInvestigation?.evidenceState ?? 'not_bound');
  const intent = transaction?.intent ?? decision?.intent ?? decision?.reason ?? decision?.action ?? null;
  return <div className="mx-auto max-w-5xl space-y-4">
    <section className="rounded-2xl border border-white/10 bg-white/[0.025] p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><p className="font-mono text-[9px] uppercase tracking-[0.16em] text-slate-600">Authoritative causal record</p><h3 className="mt-1 text-sm font-semibold text-white">Correlation investigation</h3><p className="mt-1 text-xs text-slate-500">This view reports explicit backend relationships. It does not infer causation from timing or proximity.</p></div>
        <Badge variant={causalState === 'loaded' ? 'cyan' : 'amber'}>{causalState === 'loaded' ? 'BACKEND BOUND' : causalState === 'loading' ? 'LOADING' : 'UNKNOWN'}</Badge>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Fact label="Correlation" value={String(causalInvestigation?.correlationId ?? target.correlationId ?? 'UNKNOWN')} />
        <Fact label="Events" value={String(causalInvestigation?.causality?.eventCount ?? authoritativeEvents.length)} />
        <Fact label="Evidence" value={evidenceState.toUpperCase()} />
        <Fact label="Authority" value={String(causalInvestigation?.authority ?? 'NOT ESTABLISHED').toUpperCase()} />
      </div>
    </section>
    <section className="rounded-2xl border border-white/10 bg-white/[0.025] p-5">
      <div className="flex items-center gap-2"><ListChecks className="h-4 w-4 text-cyan-300" aria-hidden="true" /><h3 className="text-sm font-semibold text-white">Causality evidence chain</h3><Badge className="ml-auto" variant={hasDecision || hasCorrelation ? 'cyan' : 'amber'}>{hasDecision || hasCorrelation ? 'EVIDENCE LINKED' : 'UNKNOWN'}</Badge></div>
      <p className="mt-2 text-xs leading-5 text-slate-500">Only explicit backend identifiers create links. A correlated event or decision is evidence of association, not proof of root cause.</p>
      <div className="mt-5">
        <EvidenceChainGraph target={target} decision={decision} transaction={transaction} linkedEvents={linkedEvents} decisionState={decisionState} eventsState={eventsState} causalInvestigation={causalInvestigation} causalState={causalState} />
      </div>
      {intent && <div className="mt-4 rounded-xl border border-white/5 bg-black/20 p-3"><span className="font-mono text-[9px] uppercase tracking-[0.12em] text-slate-600">Recorded intent / decision field</span><p className="mt-1 text-xs text-slate-300">{String(intent)}</p></div>}
    </section>
    {!hasDecision && !hasCorrelation && <section className="rounded-2xl border border-dashed border-white/10 bg-white/[0.015] p-8 text-center"><AlertTriangle className="mx-auto h-8 w-8 text-slate-600" aria-hidden="true" /><h3 className="mt-4 text-sm font-semibold text-slate-200">Root cause not established</h3><p className="mt-2 text-xs leading-5 text-slate-500">No explicit decision or correlated event evidence is attached to <b className="text-slate-400">{target.label}</b>. The workspace will not infer a cause from health, timing, or UI state.</p><Badge className="mt-4" variant="amber">UNKNOWN</Badge></section>}
    {hasDecision && <section className="rounded-2xl border border-white/10 bg-white/[0.025] p-5"><div className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-emerald-300" /><h3 className="text-sm font-semibold text-white">Decision → Action Kernel</h3><Badge className="ml-auto" variant="cyan">AUTHORITATIVE</Badge></div><div className="mt-3 grid gap-3 sm:grid-cols-3"><Fact label="Decision" value={String(decisionEvidence?.decision?.decision_id ?? decision.decision_id ?? decision.id ?? 'UNKNOWN')} /><Fact label="Governed actions" value={String(decisionEvidence?.action_count ?? 0)} /><Fact label="Evidence state" value={String(decisionEvidence?.evidence_state ?? 'UNKNOWN').toUpperCase()} /></div>{Array.isArray(decisionEvidence?.actions) && decisionEvidence.actions.length > 0 && <div className="mt-4 space-y-2">{decisionEvidence.actions.slice(0, 8).map((action: any, i: number) => <div key={String(action.intent_id ?? i)} className="rounded-xl border border-white/5 bg-black/20 p-3"><div className="flex items-center justify-between gap-3"><span className="font-mono text-[10px] text-cyan-300">{String(action.action_type ?? 'ACTION')}</span><Badge variant={String(action.status ?? '').includes('succeed') ? 'success' : 'amber'}>{String(action.status ?? 'UNKNOWN').toUpperCase()}</Badge></div><div className="mt-2 grid gap-2 sm:grid-cols-3"><Fact label="Intent" value={String(action.intent_id ?? 'UNKNOWN')} /><Fact label="Execution" value={String(action.execution_id ?? 'PENDING')} /><Fact label="Provider object" value={String(action.provider_object_id ?? 'NOT YET OBSERVED')} /></div></div>)}</div>}</section>}
    {(hasDecision || hasCorrelation) && <section className="rounded-2xl border border-white/10 bg-white/[0.025] p-5"><h3 className="text-sm font-semibold text-white">Linked evidence</h3><div className="mt-3 space-y-2">{hasDecision && <Fact label="Decision" value={String(decision.id ?? target.decisionId)} />}{authoritativeEvents.slice(0, 12).map((event: any, index: number) => <div key={String(event.id ?? event.event_id ?? index)} className="rounded-xl border border-white/5 bg-black/20 p-3"><div className="flex items-center justify-between gap-3"><span className="font-mono text-[9px] uppercase tracking-[0.12em] text-cyan-300">{String(event.type ?? event.event_type ?? event.name ?? 'EVENT')}</span><span className="font-mono text-[9px] text-slate-600">{formatTime(event.timestamp ?? event.created_at ?? event.occurredAt)}</span></div><p className="mt-1 text-xs text-slate-400">{String(event.message ?? event.summary ?? event.description ?? 'Backend event linked by explicit identifier.')}</p></div>)}</div></section>}
  </div>;
}

function ChainStep({ label, value, state }: { label: string; value: string; state: string }) { return <div className="rounded-xl border border-white/5 bg-black/20 p-3"><span className="block font-mono text-[9px] uppercase tracking-[0.12em] text-slate-600">{label}</span><strong className="mt-1 block truncate font-mono text-xs text-slate-300">{value}</strong><span className="mt-1 block font-mono text-[8px] uppercase tracking-[0.12em] text-slate-600">{state}</span></div>; }

function ExecutionPanel({ target, lastCommand, transaction, transactionState }: { target: InvestigationTarget; lastCommand: ReturnType<typeof useStore.getState>['lastCommand']; transaction?: any; transactionState: 'idle' | 'loading' | 'loaded' | 'error' }) {
  if (transactionState === 'loading') return <UnknownPanel title="Execution" description="Recovering the durable command transaction from KCPG." icon={Command} />;
  if (transaction) return <section className="mx-auto max-w-4xl rounded-2xl border border-white/10 bg-white/[0.025] p-5"><div className="flex items-center gap-2"><Command className="h-4 w-4 text-cyan-300" /><h3 className="text-sm font-semibold text-white">Durable command transaction</h3><Badge className="ml-auto" variant="cyan">KCPG</Badge></div><div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3"><Fact label="Command" value={String(transaction.commandId ?? target.commandId ?? 'UNKNOWN')} /><Fact label="Transaction" value={String(transaction.transactionId ?? target.transactionId ?? 'UNKNOWN')} /><Fact label="Phase" value={String(transaction.phase ?? 'UNKNOWN').toUpperCase()} /><Fact label="Autonomy" value={String(transaction.autonomyLevel ?? 'UNKNOWN')} /><Fact label="Risk" value={String(transaction.risk ?? 'UNKNOWN')} /><Fact label="Correlation" value={String(transaction.correlationId ?? 'UNKNOWN')} /></div></section>;
  const relevant = lastCommand?.id === target.id ? lastCommand : null;
  if (!relevant) return <UnknownPanel title="Execution" description="No target-linked governed command is available in the current frontend evidence set. Execution is never inferred from an event, page state, or HTTP response alone." icon={Command} />;
  return <section className="mx-auto max-w-4xl rounded-2xl border border-white/10 bg-white/[0.025] p-5"><div className="flex items-center gap-2"><Command className="h-4 w-4 text-cyan-300" /><h3 className="text-sm font-semibold text-white">Governed execution</h3></div><div className="mt-4 grid gap-3 sm:grid-cols-2"><Fact label="Command" value={relevant.id} /><Fact label="Lifecycle" value={relevant.lifecycle.toUpperCase()} /><Fact label="Observed" value={formatTime(relevant.at)} /><Fact label="Correlation" value={relevant.correlationId ?? 'UNKNOWN'} /></div></section>;
}

function VerificationPanel({ target, transaction, transactionState }: { target: InvestigationTarget; transaction?: any; transactionState: 'idle' | 'loading' | 'loaded' | 'error' }) {
  if (transactionState === 'loading') return <UnknownPanel title="Verification" description="Recovering authoritative verification state from KCPG." icon={CheckCircle2} />;
  const verification = transaction?.verification;
  const outcome = String(verification?.outcome ?? 'not_available');
  const evidenceCount = Array.isArray(verification?.evidence) ? verification.evidence.length : 0;
  if (transaction) return <section className="mx-auto max-w-4xl rounded-2xl border border-white/10 bg-white/[0.025] p-5"><div className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-cyan-300" /><h3 className="text-sm font-semibold text-white">Authoritative reconciliation</h3><Badge className="ml-auto" variant={outcome === 'succeeded' || outcome === 'verified' ? 'emerald' : 'amber'}>{outcome.toUpperCase()}</Badge></div><div className="mt-4 grid gap-3 sm:grid-cols-3"><Fact label="Transaction phase" value={String(transaction.phase ?? 'UNKNOWN').toUpperCase()} /><Fact label="Verification outcome" value={outcome.toUpperCase()} /><Fact label="Evidence records" value={String(evidenceCount)} /></div>{evidenceCount > 0 && <div className="mt-4 grid gap-3 sm:grid-cols-2">{verification.evidence.slice(0, 12).map((item: unknown, i: number) => <article key={i} className="min-w-0 rounded-xl border border-white/5 bg-black/20 p-3">{typeof item === 'object' && item !== null ? <StructuredRecord value={item} /> : <p className="break-words text-xs leading-5 text-slate-300">{String(item ?? 'Not supplied')}</p>}</article>)}</div>}</section>;
  const evidence = target.evidence;
  return <section className="mx-auto max-w-4xl rounded-2xl border border-dashed border-white/10 bg-white/[0.015] p-8 text-center">
    <CheckCircle2 className="mx-auto h-8 w-8 text-slate-600" aria-hidden="true" />
    <h3 className="mt-4 text-sm font-semibold text-slate-200">Execution verification</h3>
    <p className="mt-2 text-xs leading-5 text-slate-500">{evidence?.status && Number(evidence.status) >= 200 && Number(evidence.status) < 300 ? 'The source returned HTTP success, but that is not execution verification. A provider result, state transition, or reconciliation record is required.' : 'No authoritative reconciliation evidence is attached to this target.'}</p>
    <Badge className="mt-4" variant="amber">NOT VERIFIED</Badge>
  </section>;
}

function CommandEvidence({ lastCommand }: { lastCommand: ReturnType<typeof useStore.getState>['lastCommand'] }) {
  return <section className="mx-auto max-w-4xl rounded-2xl border border-white/10 bg-white/[0.025] p-5"><div className="flex items-center gap-2"><Command className="h-4 w-4 text-cyan-300" aria-hidden="true" /><h3 className="text-sm font-semibold text-white">Command evidence</h3></div>{lastCommand ? <div className="mt-4 grid gap-3 sm:grid-cols-2"><Fact label="Command" value={lastCommand.id} /><Fact label="Lifecycle" value={lastCommand.lifecycle.toUpperCase()} /><Fact label="Observed" value={formatTime(lastCommand.at)} /><Fact label="Correlation" value={lastCommand.correlationId ?? 'UNKNOWN'} /></div> : <UnknownPanel title="No command observed" description="No governed command has been observed in the current frontend session." icon={Command} />}</section>;
}

function UnknownPanel({ title, description, icon: Icon }: { title: string; description: string; icon: typeof Activity }) {
  return <section className="mx-auto flex min-h-[320px] max-w-4xl items-center justify-center rounded-2xl border border-dashed border-white/10 bg-white/[0.015] p-8 text-center"><div className="max-w-md"><Icon className="mx-auto h-8 w-8 text-slate-600" aria-hidden="true" /><h3 className="mt-4 text-sm font-semibold text-slate-200">{title}</h3><p className="mt-2 text-xs leading-5 text-slate-500">{description}</p><Badge className="mt-4" variant="amber">UNKNOWN</Badge></div></section>;
}

function Fact({ label, value }: { label: string; value: string }) { return <div className="rounded-xl border border-white/5 bg-black/20 p-3"><span className="block font-mono text-[9px] uppercase tracking-[0.12em] text-slate-600">{label}</span><strong className="mt-1 block truncate font-mono text-xs text-slate-300">{value}</strong></div>; }
function Signal({ label, value, good }: { label: string; value: string; good: boolean }) { return <div className="text-right"><span className="block font-mono text-[8px] uppercase tracking-[0.12em] text-slate-600">{label}</span><span className={cn('font-mono text-[10px]', good ? 'text-emerald-300' : 'text-amber-300')}>{value}</span></div>; }
