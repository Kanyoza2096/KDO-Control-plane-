import type { ReactNode } from 'react';
import { useState, useEffect, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useStore } from '../../store/useStore';
import { getVisiblePages } from '../../pages/registry';
import {
  Search,
  Layers,
  X,
  ArrowRight,
  ShieldAlert,
  Eye,
  Wrench,
} from 'lucide-react';
import {
  GOVERNED_COMMANDS,
  riskBadge,
} from '../../lib/commands';
import { cn } from '../../lib/utils';
import type { ExecutableCommand } from '../../lib/commands';
import { useOperatorWorkspaceStore } from '../../store/useOperatorWorkspaceStore';

type PaletteItem = {
  id: string;
  label: string;
  group: string;
  risk?: ExecutableCommand['risk'];
  shortcut?: string;
  icon: ReactNode;
  run: () => void | Promise<void>;
};

export function CommandBar() {
  const {
    commandPaletteOpen,
    setCommandPaletteOpen,
    setCurrentPage,
  } = useStore();

  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const toggleInspector = useOperatorWorkspaceStore((s) => s.toggleInspector);
  const openCommandConsole = useOperatorWorkspaceStore((s) => s.openCommandConsole);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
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
      setTimeout(() => inputRef.current?.focus(), 50);
      setSelected(0);
    } else {
      setSearch('');
    }
  }, [commandPaletteOpen]);

  const items: PaletteItem[] = useMemo(() => {
    const workspace: PaletteItem = {
      id: 'workspace-inspector',
      label: 'Open operator inspector',
      group: 'Workspace',
      risk: 'safe',
      icon: <Layers className="w-4 h-4 text-cyan-400" />,
      run: () => {
        toggleInspector();
        setCommandPaletteOpen(false);
      },
    };

    const nav: PaletteItem[] = getVisiblePages().map((page) => ({
      id: `nav-${page.id}`,
      label: `Go to ${page.label}`,
      group: 'Navigate',
      risk: 'safe' as const,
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
      risk: c.risk,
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

    return [workspace, ...governed, ...nav];
  }, [setCurrentPage, setCommandPaletteOpen, toggleInspector, openCommandConsole]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter((i) => i.label.toLowerCase().includes(q) || i.group.toLowerCase().includes(q));
  }, [items, search]);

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
    if (!commandPaletteOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelected((s) => Math.min(s + 1, filtered.length - 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelected((s) => Math.max(s - 1, 0));
      } else if (e.key === 'Enter' && filtered[selected]) {
        e.preventDefault();
        void filtered[selected].run();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [commandPaletteOpen, filtered, selected]);

  let flatIndex = -1;

  return (
    <AnimatePresence>
      {commandPaletteOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setCommandPaletteOpen(false)}
            className="fixed inset-0 bg-black/75 backdrop-blur-md"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -10 }}
            transition={{ duration: 0.15 }}
            className="relative w-full max-w-2xl w-[calc(100vw-1.5rem)] bg-[#0d111b] border border-white/10 rounded-2xl shadow-2xl overflow-hidden z-10"
          >
            <div className="flex items-center px-4 py-3.5 border-b border-white/10">
              <Search className="w-5 h-5 text-cyan-400 mr-3 shrink-0" />
              <input
                ref={inputRef}
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setSelected(0);
                }}
                placeholder="Command or jump… (risk-labelled actions require confirm)"
                className="w-full bg-transparent text-slate-100 placeholder-slate-500 text-sm focus:outline-none font-mono"
              />
              <button
                type="button"
                onClick={() => setCommandPaletteOpen(false)}
                className="ml-2 text-slate-500 hover:text-slate-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="max-h-[420px] overflow-y-auto py-2">
              {groups.length === 0 && (
                <p className="px-4 py-6 text-center text-xs font-mono text-slate-500">
                  No matching commands
                </p>
              )}
              {groups.map(([group, groupItems]) => (
                <div key={group} className="mb-2">
                  <div className="px-4 py-1 text-[10px] font-mono uppercase tracking-wider text-slate-600">
                    {group}
                  </div>
                  {groupItems.map((item) => {
                    flatIndex += 1;
                    const idx = flatIndex;
                    const active = idx === selected;
                    const badge = item.risk ? riskBadge(item.risk) : null;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onMouseEnter={() => setSelected(idx)}
                        onClick={() => void item.run()}
                        className={cn(
                          'w-full flex items-center gap-3 px-4 py-3.5 sm:py-2.5 text-left text-sm font-mono transition-colors min-h-[48px]',
                          active ? 'bg-cyan-500/10 text-cyan-100' : 'text-slate-300 hover:bg-white/[0.03]'
                        )}
                      >
                        <span className="shrink-0">{item.icon}</span>
                        <span className="flex-1 truncate">{item.label}</span>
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

            <div className="px-4 py-2 border-t border-white/5 text-[10px] font-mono text-slate-600 flex justify-between">
              <span className="hidden sm:inline">↑↓ navigate · ↵ run · esc close</span><span className="sm:hidden">tap to run</span>
              <span>Dangerous commands never report success on failure</span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
