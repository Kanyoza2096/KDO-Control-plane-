import { useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Activity,
  CheckCircle2,
  CircleHelp,
  Command,
  ExternalLink,
  Keyboard,
  PanelRightClose,
  Search as SearchIcon,
  Radio,
  ShieldCheck,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { useStore } from '../../store/useStore';
import { useOperatorWorkspaceStore } from '../../store/useOperatorWorkspaceStore';
import { useInvestigationWorkspaceStore } from '../../store/useInvestigationWorkspaceStore';
import { PAGE_BY_ID, pagesByLevel, resolvePageId, type PageLevel } from '../../pages/registry';
import { Badge } from '../ui/Badge';
import { cn } from '../../lib/utils';

const LEVELS: PageLevel[] = ['command', 'intelligence', 'organism', 'operations', 'governance'];

function formatAge(lastSyncAt: string | null): string {
  if (!lastSyncAt) return 'No authoritative sample';
  const timestamp = Date.parse(lastSyncAt);
  if (!Number.isFinite(timestamp)) return 'Invalid sample timestamp';
  const seconds = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  if (seconds < 60) return `${seconds}s ago`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  return `${Math.floor(seconds / 3600)}h ago`;
}

export function OperatorInspector() {
  const open = useOperatorWorkspaceStore((s) => s.inspectorOpen);
  const setOpen = useOperatorWorkspaceStore((s) => s.setInspectorOpen);
  const currentPage = useStore((s) => s.currentPage);
  const workspaceId = useStore((s) => s.workspaceId);
  const operatorRole = useStore((s) => s.operatorRole);
  const live = useStore((s) => s.isUsingLiveBackendData);
  const wsConnected = useStore((s) => s.wsConnected);
  const lastSyncAt = useStore((s) => s.lastSyncAt);
  const credentialStatus = useStore((s) => s.credentialStatus);
  const lastCommand = useStore((s) => s.lastCommand);
  const setCurrentPage = useStore((s) => s.setCurrentPage);
  const openInvestigation = useInvestigationWorkspaceStore((s) => s.openInvestigation);
  const panelRef = useRef<HTMLDivElement>(null);

  const page = PAGE_BY_ID[resolvePageId(currentPage)];
  const syncAge = useMemo(() => formatAge(lastSyncAt), [lastSyncAt]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
      if ((event.ctrlKey || event.metaKey) && event.shiftKey && event.key.toLowerCase() === 'i') {
        event.preventDefault();
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, setOpen]);

  useEffect(() => {
    if (!open) return;
    panelRef.current?.focus();
  }, [open]);

  const feedState = live ? 'AUTHORITATIVE' : 'UNKNOWN';
  const feedVariant = live ? 'emerald' : 'amber';

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.button
            type="button"
            aria-label="Close operator inspector"
            className="fixed inset-0 z-[54] bg-black/45 backdrop-blur-[2px] md:bg-black/20"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(false)}
          />
          <motion.aside
            ref={panelRef}
            tabIndex={-1}
            aria-label="Operator inspector"
            role="dialog"
            aria-modal="true"
            initial={{ opacity: 0, x: 32 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 32 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            className="fixed right-0 top-0 z-[55] h-dvh w-full max-w-[420px] border-l border-white/10 bg-[#090c14]/98 shadow-2xl outline-none backdrop-blur-xl"
          >
            <div className="flex h-full flex-col">
              <header className="flex items-center justify-between border-b border-white/10 px-4 py-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-cyan-500/20 bg-cyan-500/10">
                    <PanelRightClose className="h-4 w-4 text-cyan-300" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="truncate text-sm font-semibold text-white">Operator Inspector</h2>
                    <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-slate-500">Context · evidence · controls</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="flex min-h-11 min-w-11 items-center justify-center rounded-xl text-slate-400 transition hover:bg-white/5 hover:text-white focus:outline-none focus:ring-2 focus:ring-cyan-400/50"
                  aria-label="Close operator inspector"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </header>

              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                <section className="rounded-2xl border border-white/10 bg-white/[0.025] p-4">
                  <div className="mb-3 flex items-start justify-between gap-3">
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-slate-500">Current surface</p>
                      <h3 className="mt-1 text-lg font-semibold text-white">{page?.label ?? 'Mission Control'}</h3>
                    </div>
                    <Badge variant="cyan" size="sm">{page?.level ?? 'command'}</Badge>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="rounded-xl border border-white/5 bg-black/20 p-3">
                      <span className="text-slate-500">Workspace</span>
                      <strong className="mt-1 block truncate font-mono text-slate-200">{workspaceId || 'UNKNOWN'}</strong>
                    </div>
                    <div className="rounded-xl border border-white/5 bg-black/20 p-3">
                      <span className="text-slate-500">Role</span>
                      <strong className="mt-1 block font-mono uppercase text-slate-200">{operatorRole}</strong>
                    </div>
                  </div>
                </section>

                <section className="rounded-2xl border border-white/10 bg-white/[0.025] p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-slate-500">Authority</p>
                      <h3 className="mt-1 text-sm font-semibold text-white">System truth signals</h3>
                    </div>
                    <ShieldCheck className="h-4 w-4 text-cyan-300" aria-hidden="true" />
                  </div>
                  <div className="space-y-2">
                    <StatusRow icon={Activity} label="Data authority" value={feedState} variant={feedVariant} />
                    <StatusRow icon={wsConnected ? Wifi : WifiOff} label="Realtime" value={wsConnected ? 'CONNECTED' : 'OFFLINE'} variant={wsConnected ? 'emerald' : 'amber'} />
                    <StatusRow icon={Radio} label="Credential" value={credentialStatus.toUpperCase()} variant={credentialStatus === 'active' ? 'emerald' : 'amber'} />
                    <div className="flex items-center justify-between rounded-xl border border-white/5 bg-black/20 px-3 py-2.5 text-xs">
                      <span className="text-slate-500">Last sample</span>
                      <span className="font-mono text-slate-300">{syncAge}</span>
                    </div>
                  </div>
                </section>

                <section className="rounded-2xl border border-white/10 bg-white/[0.025] p-4">
                  <div className="mb-3 flex items-center gap-2">
                    <Command className="h-4 w-4 text-cyan-300" aria-hidden="true" />
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-slate-500">Command state</p>
                      <h3 className="mt-1 text-sm font-semibold text-white">Latest governed action</h3>
                    </div>
                  </div>
                  {lastCommand ? (
                    <div className="rounded-xl border border-white/5 bg-black/20 p-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate font-mono text-xs text-slate-200">{lastCommand.id}</p>
                          <p className="mt-1 text-xs text-slate-500">{lastCommand.message}</p>
                        </div>
                        <Badge variant={lastCommand.lifecycle === 'completed' ? 'emerald' : 'amber'}>{lastCommand.lifecycle}</Badge>
                      </div>
                      {lastCommand.correlationId && <p className="mt-3 truncate font-mono text-[10px] text-slate-600">corr {lastCommand.correlationId}</p>}
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 rounded-xl border border-dashed border-white/10 px-3 py-4 text-xs text-slate-500">
                      <CircleHelp className="h-4 w-4 shrink-0" aria-hidden="true" />
                      No governed command observed in this session.
                    </div>
                  )}
                </section>

                <section className="rounded-2xl border border-cyan-500/15 bg-cyan-500/[0.035] p-4">
                  <div className="flex items-start gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-cyan-500/20 bg-cyan-500/10">
                      <SearchIcon className="h-4 w-4 text-cyan-300" aria-hidden="true" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-cyan-300/70">Investigation</p>
                      <h3 className="mt-1 text-sm font-semibold text-white">Open contextual workspace</h3>
                      <p className="mt-1 text-xs leading-5 text-slate-500">Keep evidence, state, decisions and command context together without leaving this surface.</p>
                      <button
                        type="button"
                        className="mt-3 inline-flex min-h-10 items-center gap-2 rounded-xl border border-cyan-500/20 bg-cyan-500/10 px-3 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-500/15 focus:outline-none focus:ring-2 focus:ring-cyan-400/50"
                        onClick={() => { openInvestigation({ kind: 'page', id: resolvePageId(currentPage), label: page?.label ?? 'Mission Control' }); setOpen(false); }}
                      >
                        Investigate current surface
                      </button>
                    </div>
                  </div>
                </section>

                <section className="rounded-2xl border border-white/10 bg-white/[0.025] p-4">
                  <div className="mb-3 flex items-center gap-2">
                    <Keyboard className="h-4 w-4 text-cyan-300" aria-hidden="true" />
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-slate-500">Operator shortcuts</p>
                      <h3 className="mt-1 text-sm font-semibold text-white">Fast navigation</h3>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <Shortcut keys="⌘K" label="Command palette" />
                    <Shortcut keys="Ctrl⇧I" label="Inspector" />
                    <Shortcut keys="Ctrl⇧E" label="Investigation workspace" />
                    <Shortcut keys="Esc" label="Close active surface" />
                    <Shortcut keys="↑ ↓" label="Move in command palette" />
                  </div>
                </section>

                <section>
                  <div className="mb-2 flex items-center justify-between px-1">
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-slate-500">Navigate</p>
                      <h3 className="mt-1 text-sm font-semibold text-white">Control-plane surfaces</h3>
                    </div>
                    <ExternalLink className="h-3.5 w-3.5 text-slate-600" aria-hidden="true" />
                  </div>
                  <div className="space-y-2">
                    {LEVELS.map((level) => {
                      const pages = pagesByLevel(level).slice(0, 4);
                      return (
                        <div key={level} className="rounded-xl border border-white/5 bg-white/[0.015] p-2">
                          <p className="px-2 pb-1 font-mono text-[9px] uppercase tracking-[0.16em] text-slate-600">{level}</p>
                          {pages.map((item) => (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => { setCurrentPage(item.id); setOpen(false); }}
                              className={cn(
                                'flex min-h-10 w-full items-center justify-between rounded-lg px-2 text-left text-xs transition',
                                item.id === resolvePageId(currentPage) ? 'bg-cyan-500/10 text-cyan-200' : 'text-slate-400 hover:bg-white/5 hover:text-white'
                              )}
                            >
                              <span>{item.label}</span>
                              {item.id === resolvePageId(currentPage) && <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />}
                            </button>
                          ))}
                        </div>
                      );
                    })}
                  </div>
                </section>
              </div>

              <footer className="border-t border-white/10 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
                <p className="text-center font-mono text-[9px] uppercase tracking-[0.14em] text-slate-600">Projector surface · backend remains authoritative</p>
              </footer>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}

function StatusRow({ icon: Icon, label, value, variant }: { icon: typeof Activity; label: string; value: string; variant: 'emerald' | 'amber' }) {
  return (
    <div className="flex items-center justify-between rounded-xl border border-white/5 bg-black/20 px-3 py-2.5">
      <span className="flex items-center gap-2 text-xs text-slate-500"><Icon className="h-3.5 w-3.5" aria-hidden="true" />{label}</span>
      <Badge variant={variant} size="sm" liveDot>{value}</Badge>
    </div>
  );
}

function Shortcut({ keys, label }: { keys: string; label: string }) {
  return (
    <div className="flex items-center justify-between rounded-lg px-2 py-2 text-xs">
      <span className="text-slate-500">{label}</span>
      <kbd className="rounded-md border border-white/10 bg-black/30 px-2 py-1 font-mono text-[10px] text-slate-300">{keys}</kbd>
    </div>
  );
}
