import { useEffect, useMemo, useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Activity, AlertTriangle, BarChart3, CheckCircle2, ChevronRight, Command,
  FileSearch, GitBranch, History, ListChecks, PanelTopClose, Radio, Search,
  ShieldCheck, TerminalSquare, X,
} from 'lucide-react';
import { useStore } from '../../store/useStore';
import { useInvestigationWorkspaceStore, type InvestigationTab } from '../../store/useInvestigationWorkspaceStore';
import { Badge } from '../ui/Badge';
import { cn } from '../../lib/utils';

const TABS: Array<{ id: InvestigationTab; label: string; icon: typeof Activity }> = [
  { id: 'overview', label: 'Overview', icon: PanelTopClose },
  { id: 'timeline', label: 'Timeline', icon: History },
  { id: 'evidence', label: 'Evidence', icon: FileSearch },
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

  const incident = useMemo(
    () => target?.kind === 'incident' ? incidents.find((item) => item.id === target.id) ?? null : null,
    [incidents, target],
  );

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
                <Signal label="Sync" value={lastSyncAt ? formatTime(lastSyncAt) : 'NO SAMPLE'} good={Boolean(lastSyncAt)} />
              </div>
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
                {tab === 'overview' && <Overview target={target} incident={incident} live={live} activities={activities.length} workflows={workflows.length} lastCommand={lastCommand} activeProposal={Boolean(activeProposal)} />}
                {tab === 'timeline' && <UnknownPanel title="Timeline" description="No normalized event timeline is available from the frontend contract yet." icon={History} />}
                {tab === 'evidence' && <UnknownPanel title="Evidence" description="Evidence remains backend-authoritative. The frontend will render supplied evidence without inventing findings." icon={FileSearch} />}
                {tab === 'metrics' && <UnknownPanel title="Metrics" description="No investigation-scoped metric series has been supplied by the current frontend contract." icon={BarChart3} />}
                {tab === 'logs' && <UnknownPanel title="Logs" description="No investigation-scoped log stream is available in the current frontend state." icon={TerminalSquare} />}
                {tab === 'traces' && <UnknownPanel title="Traces" description="No trace spans are currently attached to this investigation context." icon={GitBranch} />}
                {tab === 'decisions' && <UnknownPanel title="Decisions" description="Decision evidence will appear when supplied by the intelligence contract." icon={ListChecks} />}
                {tab === 'commands' && <CommandEvidence lastCommand={lastCommand} />}
              </main>
            </div>
          </motion.section>
        </>
      )}
    </AnimatePresence>
  );
}

function Overview({ target, incident, live, activities, workflows, lastCommand, activeProposal }: { target: { kind: string; id: string; label: string }; incident: ReturnType<typeof useStore.getState>['incidents'][number] | null; live: boolean; activities: number; workflows: number; lastCommand: ReturnType<typeof useStore.getState>['lastCommand']; activeProposal: boolean }) {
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
            <Fact label="Target ID" value={target.id} />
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
      <section className="rounded-2xl border border-dashed border-white/10 bg-black/10 p-5">
        <div className="flex items-start gap-3">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
          <div><h3 className="text-sm font-semibold text-white">Evidence discipline</h3><p className="mt-1 text-xs leading-5 text-slate-500">A missing investigation artifact is shown as unknown rather than replaced with synthetic charts, timestamps, health scores, or inferred events.</p></div>
        </div>
      </section>
    </div>
  );
}

function CommandEvidence({ lastCommand }: { lastCommand: ReturnType<typeof useStore.getState>['lastCommand'] }) {
  return <section className="mx-auto max-w-4xl rounded-2xl border border-white/10 bg-white/[0.025] p-5"><div className="flex items-center gap-2"><Command className="h-4 w-4 text-cyan-300" aria-hidden="true" /><h3 className="text-sm font-semibold text-white">Command evidence</h3></div>{lastCommand ? <div className="mt-4 grid gap-3 sm:grid-cols-2"><Fact label="Command" value={lastCommand.id} /><Fact label="Lifecycle" value={lastCommand.lifecycle.toUpperCase()} /><Fact label="Observed" value={formatTime(lastCommand.at)} /><Fact label="Correlation" value={lastCommand.correlationId ?? 'UNKNOWN'} /></div> : <UnknownPanel title="No command observed" description="No governed command has been observed in the current frontend session." icon={Command} />}</section>;
}

function UnknownPanel({ title, description, icon: Icon }: { title: string; description: string; icon: typeof Activity }) {
  return <section className="mx-auto flex min-h-[320px] max-w-4xl items-center justify-center rounded-2xl border border-dashed border-white/10 bg-white/[0.015] p-8 text-center"><div className="max-w-md"><Icon className="mx-auto h-8 w-8 text-slate-600" aria-hidden="true" /><h3 className="mt-4 text-sm font-semibold text-slate-200">{title}</h3><p className="mt-2 text-xs leading-5 text-slate-500">{description}</p><Badge className="mt-4" variant="amber">UNKNOWN</Badge></div></section>;
}

function Fact({ label, value }: { label: string; value: string }) { return <div className="rounded-xl border border-white/5 bg-black/20 p-3"><span className="block font-mono text-[9px] uppercase tracking-[0.12em] text-slate-600">{label}</span><strong className="mt-1 block truncate font-mono text-xs text-slate-300">{value}</strong></div>; }
function Signal({ label, value, good }: { label: string; value: string; good: boolean }) { return <div className="text-right"><span className="block font-mono text-[8px] uppercase tracking-[0.12em] text-slate-600">{label}</span><span className={cn('font-mono text-[10px]', good ? 'text-emerald-300' : 'text-amber-300')}>{value}</span></div>; }
