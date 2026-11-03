import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Activity,
  BriefcaseBusiness,
  CheckCircle2,
  Command,
  RefreshCw,
  Search,
  ShieldCheck,
  X,
  Zap,
} from 'lucide-react';
import { useStore } from '../../store/useStore';
import { useOperatorWorkspaceStore } from '../../store/useOperatorWorkspaceStore';
import { listKCPGCommands, getKCPGJobs } from '../../lib/kcpgDomain';
import { CONTROL_COMMANDS, roleRank } from '../../lib/controlPlaneCommands';
import type {
  KCPGCommandDescriptor,
  KCPGJobSummary,
} from '../../lib/kcpgDomainContracts';
import { cn } from '../../lib/utils';

// ─── Status color mapping ───────────────────────────────────────────────────

function statusClass(status: string) {
  const s = String(status ?? '').toLowerCase();
  if (['completed', 'published', 'succeeded', 'success', 'ready'].includes(s)) {
    return 'text-emerald-300 border-emerald-400/20 bg-emerald-400/5';
  }
  if (['failed', 'cancelled', 'error'].includes(s)) {
    return 'text-rose-300 border-rose-400/20 bg-rose-400/5';
  }
  return 'text-amber-200 border-amber-400/20 bg-amber-400/5';
}

// ─── Unified command catalog item ──────────────────────────────────────────
// Both `gateway` and `local-policy` catalogs share the same render shape so
// downstream code never has to branch on source.

interface CommandCatalogItem {
  id: string;
  description: string;
  minRole: string;
  risk?: string;
  scopes?: string[];
  workspaceRequired?: boolean;
  catalogSource: 'gateway' | 'local-policy';
}

// ─── Main component ─────────────────────────────────────────────────────────

export function OperatorMissionCenter() {
  const open = useOperatorWorkspaceStore((s) => s.missionCenterOpen);
  const setOpen = useOperatorWorkspaceStore((s) => s.setMissionCenterOpen);
  const openCommandConsole = useOperatorWorkspaceStore((s) => s.openCommandConsole);

  const operatorRole = useStore((s) => s.operatorRole);
  const workspaceId = useStore((s) => s.workspaceId);
  const wsConnected = useStore((s) => s.wsConnected);
  const isUsingLiveBackendData = useStore((s) => s.isUsingLiveBackendData);
  const lastCommand = useStore((s) => s.lastCommand);
  const activities = useStore((s) => s.activities);

  const [commands, setCommands] = useState<KCPGCommandDescriptor[]>([]);
  const [jobs, setJobs] = useState<KCPGJobSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [commandSearch, setCommandSearch] = useState('');

  // ── Fetch ────────────────────────────────────────────────────────────────
  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [remoteCommands, remoteJobs] = await Promise.all([
        listKCPGCommands(),
        getKCPGJobs(),
      ]);
      setCommands(remoteCommands);
      setJobs(remoteJobs.slice(0, 12));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'KCPG control data unavailable');
      // Do not leave a previous Gateway registry looking current after a
      // failed refresh. Honesty over stale data.
      setCommands([]);
      setJobs([]);
    } finally {
      setLoading(false);
    }
  }, []);

  // ── Lifecycle ────────────────────────────────────────────────────────────
  useEffect(() => {
    if (open) void refresh();
  }, [open, refresh]);

  // Escape-to-close. Also clears search so a re-open starts fresh.
  useEffect(() => {
    if (!open) return;

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);

    return () => {
      window.removeEventListener('keydown', onKey);
    };
  }, [open, setOpen]);

  // Reset search on close so the next open doesn't carry stale filter text.
  useEffect(() => {
    if (!open) setCommandSearch('');
  }, [open]);

  // ── Catalog derivation ───────────────────────────────────────────────────
  const visibleCommands = useMemo(
    () => commands.filter((c) => roleRank(operatorRole) >= roleRank(c.minRole)),
    [commands, operatorRole],
  );

  const fallbackCommands = useMemo(
    () =>
      CONTROL_COMMANDS.filter((c) => roleRank(operatorRole) >= roleRank(c.requiredRole)),
    [operatorRole],
  );

  const commandCatalog = useMemo<CommandCatalogItem[]>(() => {
    if (commands.length > 0) {
      return visibleCommands.map((command) => ({
        id: command.id,
        description: command.description,
        minRole: command.minRole,
        risk: command.risk,
        scopes: command.scopes,
        workspaceRequired: command.workspaceRequired,
        catalogSource: 'gateway',
      }));
    }
    return fallbackCommands.map((command) => ({
      id: command.id,
      description: command.description,
      minRole: command.requiredRole,
      risk: command.risk,
      scopes: command.scopes,
      workspaceRequired: command.workspaceRequired,
      catalogSource: 'local-policy',
    }));
  }, [commands.length, visibleCommands, fallbackCommands]);

  const filteredCommands = useMemo(() => {
    const query = commandSearch.trim().toLowerCase();
    if (!query) return commandCatalog.slice(0, 8);
    return commandCatalog
      .filter((command) =>
        `${command.id} ${command.description}`.toLowerCase().includes(query),
      )
      .slice(0, 8);
  }, [commandCatalog, commandSearch]);

  const recentEvents = useMemo(() => activities.slice(0, 6), [activities]);

  // ── Render ───────────────────────────────────────────────────────────────
  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-[65] flex items-center justify-center p-3 sm:p-6"
          role="presentation"
        >
          <motion.div
            className="absolute inset-0 bg-black/80 backdrop-blur-md"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(false)}
          />
          <motion.section
            role="dialog"
            aria-modal="true"
            aria-labelledby="mission-center-title"
            className="relative flex max-h-[calc(100dvh-1.5rem)] w-full max-w-6xl flex-col overflow-hidden rounded-3xl border border-cyan-400/15 bg-[#080c14] shadow-[0_30px_120px_rgba(0,0,0,.6)]"
            initial={{ opacity: 0, y: 18, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10 }}
          >
            {/* Header */}
            <header className="flex items-center justify-between border-b border-white/10 px-5 py-4 sm:px-6">
              <div>
                <div className="flex items-center gap-2 font-mono text-[9px] font-bold tracking-[.2em] text-cyan-300">
                  <BriefcaseBusiness className="h-3.5 w-3.5" aria-hidden="true" />
                  OPERATOR MISSION CENTER
                </div>
                <h2 id="mission-center-title" className="mt-1 text-lg font-semibold text-white">
                  Unified control-plane state
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  KCPG is authoritative. The frontend projects commands, jobs, events and verification.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void refresh()}
                  disabled={loading}
                  className="rounded-xl border border-white/10 p-2 text-slate-400 hover:bg-white/5 hover:text-white disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/40"
                  aria-label={loading ? 'Refreshing mission center' : 'Refresh mission center'}
                >
                  <RefreshCw
                    className={cn('h-4 w-4', loading && 'animate-spin')}
                    aria-hidden="true"
                  />
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded-xl p-2 text-slate-500 hover:bg-white/5 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/40"
                  aria-label="Close mission center"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
            </header>

            {/* Body */}
            <div className="grid min-h-0 flex-1 overflow-y-auto lg:grid-cols-[1.1fr_1fr]">
              {/* Left column */}
              <div className="space-y-4 border-b border-white/10 p-5 lg:border-b-0 lg:border-r sm:p-6">
                <div className="grid grid-cols-3 gap-2">
                  <Metric
                    icon={Activity}
                    label="KCPG FEED"
                    value={wsConnected ? 'LIVE' : 'OFF'}
                    good={wsConnected}
                  />
                  <Metric
                    icon={ShieldCheck}
                    label="AUTHORITY"
                    value={isUsingLiveBackendData ? 'LIVE' : 'DEGRADED'}
                    good={isUsingLiveBackendData}
                  />
                  <Metric
                    icon={Zap}
                    label="WORKSPACE"
                    value={workspaceId ? workspaceId.slice(0, 10) : 'NONE'}
                    good={Boolean(workspaceId)}
                  />
                </div>

                {/* Command surface */}
                <section className="rounded-2xl border border-white/10 bg-white/[.02] p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <div>
                      <p className="font-mono text-[9px] tracking-[.18em] text-slate-500">
                        COMMAND SURFACE
                      </p>
                      <h3 className="mt-1 text-sm font-semibold text-white">
                        Discover capabilities
                      </h3>
                    </div>
                    <Command className="h-4 w-4 text-cyan-300" aria-hidden="true" />
                  </div>

                  <label className="mb-3 flex min-h-10 items-center gap-2 rounded-xl border border-white/10 bg-black/20 px-3 focus-within:border-cyan-400/30">
                    <Search
                      className="h-3.5 w-3.5 shrink-0 text-slate-500"
                      aria-hidden="true"
                    />
                    <span className="sr-only">Search available commands</span>
                    <input
                      value={commandSearch}
                      onChange={(event) => setCommandSearch(event.target.value)}
                      placeholder="Filter by command ID or description…"
                      className="min-w-0 flex-1 bg-transparent py-2 text-xs text-slate-200 outline-none placeholder:text-slate-600"
                    />
                  </label>

                  {error && (
                    <p
                      role="alert"
                      className="mb-3 rounded-xl border border-amber-400/20 bg-amber-400/5 p-3 text-xs text-amber-200"
                    >
                      {error}
                    </p>
                  )}

                  <div className="space-y-2">
                    {filteredCommands.map((command) => (
                      <button
                        key={command.id}
                        type="button"
                        onClick={() => {
                          openCommandConsole(command.id);
                          setOpen(false);
                        }}
                        className="flex w-full items-center justify-between gap-3 rounded-xl border border-white/5 bg-black/20 p-3 text-left hover:border-cyan-400/20 hover:bg-cyan-400/[.03] focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/40"
                        aria-label={`Run command ${command.id}. ${command.description}. Risk: ${command.risk ?? 'safe'}. Source: ${command.catalogSource === 'gateway' ? 'gateway catalog' : 'local policy only'}.`}
                      >
                        <span className="min-w-0">
                          <span className="block truncate font-mono text-[10px] font-semibold text-cyan-200">
                            {command.id}
                          </span>
                          <span className="mt-1 block truncate text-xs text-slate-500">
                            {command.description}
                          </span>
                        </span>
                        <span className="flex shrink-0 flex-col items-end gap-1">
                          <span className="rounded-lg border border-white/10 px-2 py-1 font-mono text-[9px] uppercase text-slate-400">
                            {command.risk ?? 'safe'}
                          </span>
                          <span
                            className={cn(
                              'rounded-lg border px-2 py-1 font-mono text-[8px] uppercase tracking-wide',
                              command.catalogSource === 'gateway'
                                ? 'border-cyan-400/20 bg-cyan-400/[.04] text-cyan-200'
                                : 'border-amber-400/20 bg-amber-400/[.04] text-amber-200',
                            )}
                          >
                            {command.catalogSource === 'gateway'
                              ? 'GATEWAY CATALOG'
                              : 'LOCAL POLICY ONLY'}
                          </span>
                        </span>
                      </button>
                    ))}

                    {!filteredCommands.length && (
                      <p className="py-4 text-center text-xs text-slate-600">
                        {commandSearch.trim()
                          ? 'No command matches this filter.'
                          : error
                            ? 'Command catalog unavailable. Refresh to retry.'
                            : 'No commands are available for the current authority.'}
                      </p>
                    )}
                  </div>
                </section>

                {/* Last transaction */}
                <section className="rounded-2xl border border-white/10 bg-white/[.02] p-4">
                  <div className="mb-3 flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-cyan-300" aria-hidden="true" />
                    <div>
                      <p className="font-mono text-[9px] tracking-[.18em] text-slate-500">
                        LAST TRANSACTION
                      </p>
                      <h3 className="mt-1 text-sm font-semibold text-white">
                        Verification state
                      </h3>
                    </div>
                  </div>

                  {lastCommand ? (
                    <div className="rounded-xl border border-white/5 bg-black/20 p-3">
                      <div className="flex items-center justify-between gap-3">
                        <span className="truncate font-mono text-xs text-cyan-200">
                          {lastCommand.id}
                        </span>
                        <span
                          className={cn(
                            'rounded-lg border px-2 py-1 font-mono text-[9px] uppercase',
                            statusClass(lastCommand.lifecycle),
                          )}
                        >
                          {lastCommand.lifecycle}
                        </span>
                      </div>
                      <p className="mt-2 text-xs text-slate-500">
                        {lastCommand.message}
                      </p>
                      {lastCommand.correlationId && (
                        <p className="mt-2 truncate font-mono text-[9px] text-slate-600">
                          corr {lastCommand.correlationId}
                        </p>
                      )}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-600">
                      No governed command has been observed in this session.
                    </p>
                  )}
                </section>
              </div>

              {/* Right column */}
              <div className="space-y-4 p-5 sm:p-6">
                {/* Jobs */}
                <section className="rounded-2xl border border-white/10 bg-white/[.02] p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <div>
                      <p className="font-mono text-[9px] tracking-[.18em] text-slate-500">
                        EXECUTION
                      </p>
                      <h3 className="mt-1 text-sm font-semibold text-white">
                        Recent KCPG jobs
                      </h3>
                    </div>
                    <span className="font-mono text-[9px] text-slate-600">
                      {jobs.length} shown
                    </span>
                  </div>

                  <div className="space-y-2">
                    {jobs.map((job) => (
                      <div
                        key={job.id}
                        className="rounded-xl border border-white/5 bg-black/20 p-3"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <span className="truncate font-mono text-[10px] text-slate-300">
                            {job.name || job.workflow || job.id}
                          </span>
                          <span
                            className={cn(
                              'rounded-lg border px-2 py-1 font-mono text-[9px] uppercase',
                              statusClass(job.status),
                            )}
                          >
                            {job.status}
                          </span>
                        </div>
                        <div className="mt-2 flex gap-3 font-mono text-[9px] text-slate-600">
                          <span>{job.id.slice(0, 16)}</span>
                          {job.workspaceId && (
                            <span>ws:{job.workspaceId.slice(0, 8)}</span>
                          )}
                        </div>
                      </div>
                    ))}

                    {!jobs.length && (
                      <p className="py-5 text-center text-xs text-slate-600">
                        {error
                          ? 'Job query unavailable. Refresh to retry the backend request.'
                          : loading
                            ? 'Loading authoritative job records…'
                            : 'No job records returned for the current query.'}
                      </p>
                    )}
                  </div>
                </section>

                {/* Session log */}
                <section className="rounded-2xl border border-white/10 bg-white/[.02] p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <div>
                      <p className="font-mono text-[9px] tracking-[.18em] text-slate-500">
                        FRONTEND SESSION LOG
                      </p>
                      <h3 className="mt-1 text-sm font-semibold text-white">
                        Recent session activity
                      </h3>
                    </div>
                    <Activity className="h-4 w-4 text-cyan-300" aria-hidden="true" />
                  </div>

                  <div className="space-y-2">
                    {recentEvents.map((event) => (
                      <div
                        key={event.id}
                        className="rounded-xl border border-white/5 bg-black/20 px-3 py-2.5"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <span className="truncate text-xs text-slate-300">
                            {event.message}
                          </span>
                          <span className="shrink-0 font-mono text-[9px] text-slate-600">
                            {event.type}
                          </span>
                        </div>
                        {event.metadata?.correlationId && (
                          <p className="mt-1 truncate font-mono text-[9px] text-slate-600">
                            corr {String(event.metadata.correlationId)}
                          </p>
                        )}
                      </div>
                    ))}

                    {!recentEvents.length && (
                      <p className="py-5 text-center text-xs text-slate-600">
                        No event evidence has reached the projector yet.
                      </p>
                    )}
                  </div>
                </section>
              </div>
            </div>

            {/* Footer */}
            <footer className="border-t border-white/10 px-5 py-3">
              <p className="text-center font-mono text-[9px] uppercase tracking-[.14em] text-slate-600">
                Frontend projector · KCPG authoritative · organism remains behind the bridge
              </p>
            </footer>
          </motion.section>
        </div>
      )}
    </AnimatePresence>
  );
}

// ─── Metric primitive ───────────────────────────────────────────────────────

function Metric({
  icon: Icon,
  label,
  value,
  good,
}: {
  icon: typeof Activity;
  label: string;
  value: string;
  good: boolean;
}) {
  return (
    <div
      className="rounded-xl border border-white/5 bg-black/20 p-3"
      role="status"
      aria-label={`${label}: ${value}`}
    >
      <div className="flex items-center gap-1.5 font-mono text-[8px] tracking-[.12em] text-slate-600">
        <Icon className="h-3 w-3" aria-hidden="true" />
        {label}
      </div>
      <div
        className={cn(
          'mt-2 truncate font-mono text-[10px] font-bold',
          good ? 'text-emerald-300' : 'text-amber-300',
        )}
      >
        {value}
      </div>
    </div>
  );
}
