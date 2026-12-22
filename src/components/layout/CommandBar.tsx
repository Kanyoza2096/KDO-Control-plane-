import type { ReactNode } from 'react';
import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useStore } from '../../store/useStore';
import { getVisiblePages, type PageDef } from '../../pages/registry';
import { getRouteTruth } from '../../lib/routeTruth';
import {
  Search,
  Layers,
  X,
  ArrowRight,
  ShieldAlert,
  Eye,
  Wrench,
  Clock3,
  Database,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import {
  GOVERNED_COMMANDS,
  riskBadge,
} from '../../lib/commands';
import { cn } from '../../lib/utils';
import type { ExecutableCommand } from '../../lib/commands';
import { useOperatorWorkspaceStore } from '../../store/useOperatorWorkspaceStore';

type CategoryFilter = 'ALL' | 'GOVERN' | 'OBSERVE' | 'EMERGENCY' | 'NAVIGATE';

type PaletteItem = {
  id: string;
  label: string;
  group: string;
  category: Exclude<CategoryFilter, 'ALL'>;
  risk?: ExecutableCommand['risk'];
  shortcut?: string;
  description?: string;
  commandDef?: ExecutableCommand;
  pageDef?: PageDef;
  icon: ReactNode;
  run: () => void | Promise<void>;
};

const CATEGORIES: CategoryFilter[] = ['ALL', 'GOVERN', 'OBSERVE', 'EMERGENCY', 'NAVIGATE'];
const RECENT_KEY = 'kdo-recent-palette-ids';

function loadRecentIds(): string[] {
  try {
    const raw = window.localStorage.getItem(RECENT_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string').slice(0, 5) : [];
  } catch {
    return [];
  }
}

function saveRecentId(id: string) {
  try {
    const next = [id, ...loadRecentIds().filter((item) => item !== id)].slice(0, 5);
    window.localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
    // non-fatal
  }
}

function fuzzyScore(query: string, text: string): number {
  const q = query.trim().toLowerCase();
  const t = text.toLowerCase();
  if (!q) return 1;
  if (t === q) return 120;
  if (t.startsWith(q)) return 95;
  const idx = t.indexOf(q);
  if (idx >= 0) return 75 - Math.min(30, idx);

  let qi = 0;
  let score = 0;
  let consecutive = 0;
  for (let ti = 0; ti < t.length && qi < q.length; ti++) {
    if (t[ti] === q[qi]) {
      qi++;
      consecutive++;
      score += 4 + consecutive * 3 + (ti === 0 || t[ti - 1] === ' ' || t[ti - 1] === '-' ? 6 : 0);
    } else {
      consecutive = 0;
    }
  }
  return qi === q.length ? score : -1;
}

export function CommandBar() {
  const {
    commandPaletteOpen,
    setCommandPaletteOpen,
    setCurrentPage,
  } = useStore();

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<CategoryFilter>('ALL');
  const [selected, setSelected] = useState(0);
  const [recentIds, setRecentIds] = useState<string[]>(() => loadRecentIds());
  const inputRef = useRef<HTMLInputElement>(null);
  const toggleInspector = useOperatorWorkspaceStore((s) => s.toggleInspector);
  const toggleFocusMode = useOperatorWorkspaceStore((s) => s.toggleFocusMode);
  const openCommandConsole = useOperatorWorkspaceStore((s) => s.openCommandConsole);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen(!commandPaletteOpen);
      }
      if (e.key === 'Escape' && commandPaletteOpen) {
        setCommandPaletteOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [commandPaletteOpen, setCommandPaletteOpen]);

  useEffect(() => {
    if (commandPaletteOpen) {
      setTimeout(() => inputRef.current?.focus(), 40);
      setSelected(0);
      setCategory('ALL');
      setRecentIds(loadRecentIds());
    } else {
      setSearch('');
    }
  }, [commandPaletteOpen]);

  const items: PaletteItem[] = useMemo(() => {
    const workspace: PaletteItem[] = [
      {
        id: 'workspace-inspector',
        label: 'Open operator inspector',
        group: 'Workspace',
        category: 'OBSERVE',
        risk: 'safe',
        shortcut: 'Ctrl⇧I',
        description: 'View current route truth, credential authority, sync age, and shortcuts.',
        icon: <Layers className="w-4 h-4 text-cyan-400" />,
        run: () => {
          toggleInspector();
          setCommandPaletteOpen(false);
        },
      },
      {
        id: 'workspace-focus-mode',
        label: 'Toggle focus mode',
        group: 'Workspace',
        category: 'OBSERVE',
        risk: 'safe',
        shortcut: 'Ctrl\\',
        description: 'Collapse surrounding navigation and secondary strips for focused inspection.',
        icon: <Terminal className="w-4 h-4 text-cyan-400" />,
        run: () => {
          toggleFocusMode();
          setCommandPaletteOpen(false);
        },
      },
    ];

    const nav: PaletteItem[] = getVisiblePages().map((page) => ({
      id: `nav-${page.id}`,
      label: `Go to ${page.label}`,
      group: `Navigate · ${page.level}`,
      category: 'NAVIGATE',
      risk: 'safe' as const,
      pageDef: page,
      icon: <Layers className="w-4 h-4 text-cyan-400" />,
      run: () => {
        setCurrentPage(page.id);
        setCommandPaletteOpen(false);
      },
    }));

    const governed: PaletteItem[] = GOVERNED_COMMANDS.map((c) => ({
      id: c.id,
      label: c.label,
      group:
        c.group === 'emergency'
          ? 'Emergency'
          : c.group === 'govern'
            ? 'Govern'
            : 'Observe',
      category:
        c.group === 'emergency'
          ? 'EMERGENCY'
          : c.group === 'govern'
            ? 'GOVERN'
            : 'OBSERVE',
      risk: c.risk,
      commandDef: c,
      description: c.description,
      shortcut: c.risk === 'dangerous' ? 'DANGER' : c.risk === 'caution' ? 'CAUTION' : undefined,
      icon:
        c.risk === 'dangerous' ? (
          <ShieldAlert className="w-4 h-4 text-rose-400" />
        ) : c.risk === 'caution' ? (
          <Wrench className="w-4 h-4 text-amber-400" />
        ) : (
          <Eye className="w-4 h-4 text-emerald-400" />
        ),
      run: () => {
        setCommandPaletteOpen(false);
        openCommandConsole(c.id);
      },
    }));

    return [...workspace, ...governed, ...nav];
  }, [setCurrentPage, setCommandPaletteOpen, toggleInspector, toggleFocusMode, openCommandConsole]);

  const executeItem = useCallback((item: PaletteItem) => {
    saveRecentId(item.id);
    void item.run();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim();
    const pool = category === 'ALL' ? items : items.filter((item) => item.category === category);
    if (!q) {
      const recentSet = new Set(recentIds);
      const recent = recentIds
        .map((id) => pool.find((item) => item.id === id))
        .filter((item): item is PaletteItem => Boolean(item))
        .map((item) => ({ ...item, group: 'Recent' }));
      const rest = pool.filter((item) => !recentSet.has(item.id));
      return [...recent, ...rest];
    }
    return pool
      .map((item) => ({
        item,
        score: Math.max(
          fuzzyScore(q, item.label),
          fuzzyScore(q, item.group) - 10,
          item.pageDef ? fuzzyScore(q, item.pageDef.id) - 5 : -1,
        ),
      }))
      .filter((entry) => entry.score > 0)
      .sort((a, b) => b.score - a.score)
      .map((entry) => entry.item);
  }, [items, search, category, recentIds]);

  const groups = useMemo(() => {
    const map = new Map<string, PaletteItem[]>();
    for (const item of filtered) {
      const list = map.get(item.group) || [];
      list.push(item);
      map.set(item.group, list);
    }
    return Array.from(map.entries());
  }, [filtered]);

  useEffect(() => {
    if (selected >= filtered.length) setSelected(Math.max(0, filtered.length - 1));
  }, [filtered.length, selected]);

  useEffect(() => {
    if (!commandPaletteOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelected((s) => Math.min(s + 1, Math.max(0, filtered.length - 1)));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelected((s) => Math.max(s - 1, 0));
      } else if (e.key === 'Tab') {
        e.preventDefault();
        const idx = CATEGORIES.indexOf(category);
        const nextIdx = e.shiftKey
          ? (idx - 1 + CATEGORIES.length) % CATEGORIES.length
          : (idx + 1) % CATEGORIES.length;
        setCategory(CATEGORIES[nextIdx]);
        setSelected(0);
      } else if (e.key === 'Enter' && filtered[selected]) {
        e.preventDefault();
        executeItem(filtered[selected]);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [commandPaletteOpen, filtered, selected, category, executeItem]);

  const activeItem = filtered[selected] ?? null;
  const activeRouteTruth = activeItem?.pageDef ? getRouteTruth(activeItem.pageDef.id) : null;

  let flatIndex = -1;

  return (
    <AnimatePresence>
      {commandPaletteOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-14 sm:pt-20 p-3 sm:p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setCommandPaletteOpen(false)}
            className="fixed inset-0 bg-black/75 backdrop-blur-md"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -12 }}
            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
            className="kdo-command-palette kdo-command-deck relative w-full max-w-4xl overflow-hidden z-10"
          >
            <div className="flex items-center px-4 py-3.5 border-b border-white/10">
              <Search className="w-4 h-4 text-cyan-400 mr-3 shrink-0" />
              <input
                ref={inputRef}
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setSelected(0);
                }}
                placeholder="Fuzzy search commands, surfaces, or planes… (Tab filters plane)"
                className="w-full bg-transparent text-slate-100 placeholder-slate-500 text-sm focus:outline-none font-mono"
              />
              <span className="hidden sm:inline-flex items-center rounded border border-white/10 bg-white/[0.03] px-2 py-0.5 font-mono text-[10px] text-slate-400 mr-2">
                {filtered.length}
              </span>
              <button
                type="button"
                onClick={() => setCommandPaletteOpen(false)}
                aria-label="Close command deck"
                className="ml-1 text-slate-500 hover:text-slate-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="kdo-command-deck__tabs" role="tablist" aria-label="Command category filter">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={category === cat}
                  onClick={() => {
                    setCategory(cat);
                    setSelected(0);
                  }}
                  className={cn('kdo-command-deck__tab', category === cat && 'is-active')}
                >
                  {category === cat && (
                    <motion.span
                      layoutId="kdo-cmd-tab-pill"
                      className="kdo-command-deck__tab-pill"
                      transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                    />
                  )}
                  <span className="relative z-10">{cat}</span>
                </button>
              ))}
            </div>

            <div className="kdo-command-deck__body">
              <div className="kdo-command-deck__list">
                {groups.length === 0 && (
                  <p className="px-4 py-8 text-center text-xs font-mono text-slate-500">
                    No matching commands or surfaces
                  </p>
                )}
                {groups.map(([group, groupItems]) => (
                  <div key={group} className="mb-2">
                    <div className="px-4 py-1 text-[10px] font-mono uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                      {group === 'Recent' && <Clock3 className="w-3 h-3 text-cyan-400" />}
                      <span>{group}</span>
                    </div>
                    {groupItems.map((item) => {
                      flatIndex += 1;
                      const idx = flatIndex;
                      const active = idx === selected;
                      const badge = item.risk ? riskBadge(item.risk) : null;
                      return (
                        <button
                          key={`${group}-${item.id}`}
                          type="button"
                          onMouseEnter={() => setSelected(idx)}
                          onClick={() => executeItem(item)}
                          className={cn(
                            'w-full flex items-center gap-3 px-4 py-2.5 text-left text-xs sm:text-sm font-mono transition-colors min-h-[44px]',
                            active ? 'bg-cyan-500/12 text-cyan-100' : 'text-slate-300 hover:bg-white/[0.03]'
                          )}
                        >
                          <span className="shrink-0">{item.icon}</span>
                          <span className="flex-1 truncate">{item.label}</span>
                          {item.shortcut && !badge && (
                            <kbd className="rounded border border-white/10 bg-black/30 px-1.5 py-0.5 text-[9px] text-slate-400">
                              {item.shortcut}
                            </kbd>
                          )}
                          {badge && (
                            <span
                              className={cn(
                                'text-[9px] font-bold px-1.5 py-0.5 rounded border',
                                badge.tone === 'rose' && 'text-rose-400 border-rose-500/40 bg-rose-500/10',
                                badge.tone === 'amber' && 'text-amber-400 border-amber-500/40 bg-amber-500/10',
                                badge.tone === 'emerald' && 'text-emerald-400 border-emerald-500/40 bg-emerald-500/10',
                                badge.tone === 'slate' && 'text-slate-400 border-slate-600 bg-slate-800/50'
                              )}
                            >
                              {badge.label}
                            </span>
                          )}
                          {active && <ArrowRight className="w-3.5 h-3.5 text-cyan-400 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>

              <aside className="kdo-command-deck__preview hidden md:flex" aria-label="Selected command preview">
                {activeItem ? (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-cyan-300/80">
                        {activeItem.group}
                      </span>
                      {activeItem.risk && (
                        <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-slate-400">
                          RISK {activeItem.risk.toUpperCase()}
                        </span>
                      )}
                    </div>
                    <h3 className="text-sm font-semibold text-white leading-snug">{activeItem.label}</h3>

                    {activeRouteTruth ? (
                      <>
                        <p className="text-xs leading-5 text-slate-400">{activeRouteTruth.disclosure}</p>
                        <div className="kdo-command-deck__meta">
                          <div>
                            <Database className="w-3 h-3 text-cyan-300" />
                            <span>Posture: <b>{activeRouteTruth.state}</b></span>
                          </div>
                          <div>
                            <ShieldCheck className="w-3 h-3 text-cyan-300" />
                            <span>{activeRouteTruth.dataSources.length} declared sources · {activeRouteTruth.actions.length} actions</span>
                          </div>
                        </div>
                        {activeRouteTruth.notes && (
                          <p className="text-[11px] leading-4 text-slate-500">{activeRouteTruth.notes}</p>
                        )}
                      </>
                    ) : activeItem.commandDef ? (
                      <>
                        <p className="text-xs leading-5 text-slate-400">{activeItem.commandDef.description}</p>
                        <div className="kdo-command-deck__meta">
                          <div>
                            <ShieldCheck className="w-3 h-3 text-cyan-300" />
                            <span>Command ID: <b>{activeItem.commandDef.id}</b></span>
                          </div>
                          <div>
                            <Terminal className="w-3 h-3 text-cyan-300" />
                            <span>Opens Command Console for policy & parameter check</span>
                          </div>
                        </div>
                      </>
                    ) : (
                      <p className="text-xs leading-5 text-slate-400">
                        {activeItem.description ?? 'Execute workspace helper immediately.'}
                      </p>
                    )}

                    <button
                      type="button"
                      onClick={() => executeItem(activeItem)}
                      className="mt-2 inline-flex items-center gap-2 rounded-lg border border-cyan-400/30 bg-cyan-400/10 px-3 py-2 font-mono text-[11px] text-cyan-100 hover:bg-cyan-400/20 transition"
                    >
                      <span>Run selection</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <p className="text-xs font-mono text-slate-500">Select an item to preview contract & risk posture.</p>
                )}
              </aside>
            </div>

            <div className="px-4 py-2 border-t border-white/5 text-[10px] font-mono text-slate-500 flex justify-between">
              <span className="hidden sm:inline">↑↓ navigate · Tab plane · ↵ run · esc close</span>
              <span className="sm:hidden">tap to run</span>
              <span>Dangerous commands never report success on failure</span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
