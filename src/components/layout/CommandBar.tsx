import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useStore } from '../../store/useStore';
import { getVisiblePages } from '../../pages/registry';
import { 
  Search, 
  Terminal, 
  ShieldAlert, 
  Cpu, 
  Zap, 
  Radio, 
  Layers, 
  AlertTriangle, 
  Vote, 
  Sparkles,
  Command,
  X,
  ArrowRight
} from 'lucide-react';

export function CommandBar() {
  const { 
    commandPaletteOpen, 
    setCommandPaletteOpen, 
    setCurrentPage, 
    emergencyGridScram, 
    addActivity,
    showToast 
  } = useStore();
  
  const [search, setSearch] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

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
    } else {
      setSearch('');
    }
  }, [commandPaletteOpen]);


  const visiblePages = getVisiblePages();
  const COMMAND_GROUPS = [
    {
      title: 'Navigate',
      items: visiblePages.map((page) => ({
        id: `nav-${page.id}`,
        label: page.label,
        icon: <Layers className="w-4 h-4 text-cyan-400" />,
        action: () => {
          setCurrentPage(page.id);
          setCommandPaletteOpen(false);
        },
      })),
    },
    {
      title: 'Actions',
      items: [
        {
          id: 'act-scram',
          label: 'Emergency SCRAM (requires confirm)',
          icon: <Zap className="w-4 h-4 text-rose-500" />,
          action: () => {
            void emergencyGridScram();
            setCommandPaletteOpen(false);
          },
          shortcut: 'CRITICAL',
        },
        {
          id: 'act-settings',
          label: 'Open Settings',
          icon: <Cpu className="w-4 h-4 text-sky-400" />,
          action: () => {
            setCurrentPage('settings');
            setCommandPaletteOpen(false);
          },
        },
        {
          id: 'act-council',
          label: 'Open Council',
          icon: <Vote className="w-4 h-4 text-purple-400" />,
          action: () => {
            setCurrentPage('council');
            setCommandPaletteOpen(false);
          },
        },
      ],
    },
  ];

  

  const filteredGroups = COMMAND_GROUPS.map(group => ({
    ...group,
    items: group.items.filter(item => item.label.toLowerCase().includes(search.toLowerCase()))
  })).filter(group => group.items.length > 0);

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
            className="relative w-full max-w-2xl bg-[#0d111b] border border-white/10 rounded-2xl shadow-2xl overflow-hidden glass-elevated z-10 font-sans"
          >
            {/* Header / Search Input */}
            <div className="flex items-center px-4 py-3.5 border-b border-white/10">
              <Search className="w-5 h-5 text-cyan-400 mr-3 shrink-0" />
              <input
                ref={inputRef}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Type a command or jump to system (e.g. Council, Grid, Guardian)..."
                className="w-full bg-transparent text-slate-100 placeholder-slate-500 text-sm focus:outline-none font-mono"
              />
              <button
                onClick={() => setCommandPaletteOpen(false)}
                className="p-1 rounded-lg hover:bg-white/5 text-slate-400 hover:text-slate-200 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* List */}
            <div className="max-h-[380px] overflow-y-auto p-2 space-y-4">
              {filteredGroups.length === 0 ? (
                <div className="py-8 text-center text-xs font-mono text-slate-400">
                  No executable commands found for &quot;{search}&quot;
                </div>
              ) : (
                filteredGroups.map((group, idx) => (
                  <div key={idx} className="space-y-1">
                    <div className="px-3 py-1 text-[11px] font-mono font-semibold uppercase tracking-wider text-slate-500">
                      {group.title}
                    </div>
                    {group.items.map((item) => (
                      <button
                        key={item.id}
                        onClick={item.action}
                        className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-left text-sm text-slate-200 hover:bg-cyan-500/10 hover:text-cyan-300 border border-transparent hover:border-cyan-500/20 transition-colors group cursor-pointer"
                      >
                        <div className="flex items-center gap-3">
                          <div className="p-1.5 rounded-lg bg-white/5 border border-white/10 group-hover:border-cyan-500/30">
                            {item.icon}
                          </div>
                          <span className="font-medium text-xs md:text-sm">{item.label}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          {item.shortcut && (
                            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/5 text-slate-400 border border-white/10">
                              {item.shortcut}
                            </span>
                          )}
                          <ArrowRight className="w-3.5 h-3.5 text-slate-600 group-hover:text-cyan-400 transition-colors" />
                        </div>
                      </button>
                    ))}
                  </div>
                ))
              )}
            </div>

            {/* Footer */}
            <div className="px-4 py-2.5 bg-[#05060b] border-t border-white/10 flex items-center justify-between text-[11px] font-mono text-slate-400">
              <div className="flex items-center gap-3">
                <span className="flex items-center gap-1">
                  <kbd className="px-1.5 py-0.5 rounded bg-white/10 border border-white/10 text-slate-300">↑↓</kbd> navigate
                </span>
                <span className="flex items-center gap-1">
                  <kbd className="px-1.5 py-0.5 rounded bg-white/10 border border-white/10 text-slate-300">↵</kbd> select
                </span>
              </div>
              <div className="flex items-center gap-1">
                <Command className="w-3 h-3 text-cyan-400" />
                <span>KDO EXECUTIVE KERNEL</span>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
