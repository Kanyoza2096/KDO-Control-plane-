import { useEffect, useMemo, useRef, useState } from 'react';
import { BrainCircuit, Compass, Cpu, Database, GitBranch, RefreshCw, ShieldCheck, TerminalSquare, X } from 'lucide-react';
import { cn } from '../../lib/utils';

export type DirectorMode = 'situation' | 'missions' | 'decisions' | 'engines' | 'memory' | 'governance';

const MODE_ITEMS: Array<{ id: DirectorMode; label: string; detail: string; icon: typeof Compass; shortcut: string }> = [
  { id: 'situation', label: 'Situation', detail: 'Truth, attention and recent signals', icon: Compass, shortcut: '1' },
  { id: 'missions', label: 'Missions', detail: 'Mission threads, graphs and timeline', icon: GitBranch, shortcut: '2' },
  { id: 'decisions', label: 'Decisions', detail: 'Decision room and evidence context', icon: BrainCircuit, shortcut: '3' },
  { id: 'engines', label: 'Engines & workforce', detail: 'Actual engine and capability records', icon: Cpu, shortcut: '4' },
  { id: 'memory', label: 'Memory & learning', detail: 'Learning evidence and advisory plans', icon: Database, shortcut: '5' },
  { id: 'governance', label: 'Governance', detail: 'Approvals, authority and audit', icon: ShieldCheck, shortcut: '6' },
];

export function DirectorCommandPalette({ open, onClose, onSelectMode, onRefresh, onOpenOperations }: {
  open: boolean;
  onClose: () => void;
  onSelectMode: (mode: DirectorMode) => void;
  onRefresh: () => void;
  onOpenOperations: () => void;
}) {
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  const items = useMemo<Array<{ id: string; label: string; detail: string; icon: typeof Compass; shortcut?: string; action: () => void }>>(() => [
    ...MODE_ITEMS.map((item) => ({ id: item.id, label: item.label, detail: item.detail, icon: item.icon, shortcut: item.shortcut, action: () => onSelectMode(item.id) })),
    { id: 'refresh', label: 'Refresh evidence', detail: 'Re-read every Director source', icon: RefreshCw, action: onRefresh },
    { id: 'operations', label: 'Detailed operations', detail: 'Open the existing governed operations workspace', icon: TerminalSquare, action: onOpenOperations },
  ], [onOpenOperations, onRefresh, onSelectMode]);

  const filtered = items.filter((item) => `${item.label} ${item.detail}`.toLowerCase().includes(query.trim().toLowerCase()));

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setActive(0);
    const frame = window.requestAnimationFrame(() => inputRef.current?.focus());
    return () => window.cancelAnimationFrame(frame);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handler = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); onClose(); }
      if (event.key === 'Tab') {
        const focusable = dialogRef.current?.querySelectorAll<HTMLElement>('button, input, [href], [tabindex]:not([tabindex="-1"])');
        if (!focusable || focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }
      if (event.key === 'ArrowDown') { event.preventDefault(); setActive((current) => Math.min(filtered.length - 1, current + 1)); }
      if (event.key === 'ArrowUp') { event.preventDefault(); setActive((current) => Math.max(0, current - 1)); }
      if (event.key === 'Enter' && filtered[active]) { event.preventDefault(); filtered[active].action(); onClose(); }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [active, filtered, onClose, open]);

  if (!open) return null;

  return (
    <div className="kdo-dd-palette-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <div ref={dialogRef} className="kdo-dd-palette" role="dialog" aria-modal="true" aria-label="Director command palette">
        <div className="kdo-dd-palette__head">
          <TerminalSquare size={16} />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => { setQuery(event.target.value); setActive(0); }}
            placeholder="Jump to a mode or action…"
            aria-label="Filter Director commands"
          />
          <button type="button" className="kdo-dd-iconbutton" onClick={onClose} aria-label="Close command palette"><X size={15} /></button>
        </div>
        <div className="kdo-dd-palette__list" role="listbox" aria-label="Director commands">
          {filtered.length === 0 ? <div className="kdo-dd-palette__empty">No matching command.</div> : filtered.map((item, index) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                role="option"
                aria-selected={index === active}
                className={cn('kdo-dd-palette__item', index === active && 'is-active')}
                onMouseEnter={() => setActive(index)}
                onClick={() => { item.action(); onClose(); }}
              >
                <span className="kdo-dd-palette__icon"><Icon size={15} /></span>
                <span><strong>{item.label}</strong><small>{item.detail}</small></span>
                {item.shortcut && <kbd className="kdo-dd-palette__key" aria-hidden="true">{item.shortcut}</kbd>}
                <span className="kdo-dd-palette__hint">↵</span>
              </button>
            );
          })}
        </div>
        <div className="kdo-dd-palette__foot">↑ ↓ to move · Enter to open · Esc to close</div>
      </div>
    </div>
  );
}
