import { useEffect, useMemo, useRef, useState } from 'react';
import { Command, Search } from 'lucide-react';
import { cn } from '../../lib/utils';
import { filterCommands, type OperatorCommand } from '../../lib/operatorCommands';
import { KeyboardHint } from './KeyboardHint';

interface CommandPaletteProps {
  open: boolean;
  commands: readonly OperatorCommand[];
  onClose: () => void;
}

export function CommandPalette({
  open,
  commands,
  onClose,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const results = useMemo(
    () => filterCommands(query, commands).slice(0, 20),
    [query, commands],
  );

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setActiveIndex(0);
    queueMicrotask(() => inputRef.current?.focus());

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const execute = async (command: OperatorCommand) => {
    onClose();
    await command.execute();
  };

  return (
    <div
      className="fixed inset-0 z-[90] flex items-start justify-center bg-black/70 px-4 pt-[12vh] backdrop-blur-sm"
      role="presentation"
      onMouseDown={(event) => {
        if (event.currentTarget === event.target) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label="Operator command palette"
        className="w-full max-w-2xl overflow-hidden rounded-xl border border-white/10 bg-[#080c14] shadow-2xl"
      >
        <div className="flex items-center gap-3 border-b border-white/10 px-4">
          <Search className="h-4 w-4 shrink-0 text-slate-600" aria-hidden="true" />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value.slice(0, 100));
              setActiveIndex(0);
            }}
            onKeyDown={(event) => {
              if (event.key === 'ArrowDown') {
                event.preventDefault();
                setActiveIndex((index) => Math.min(index + 1, Math.max(results.length - 1, 0)));
              } else if (event.key === 'ArrowUp') {
                event.preventDefault();
                setActiveIndex((index) => Math.max(index - 1, 0));
              } else if (event.key === 'Enter' && results[activeIndex]) {
                event.preventDefault();
                void execute(results[activeIndex]);
              }
            }}
            placeholder="Search commands, workspaces, investigations..."
            aria-label="Search commands"
            className="h-14 min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-slate-700"
          />
          <KeyboardHint keys={['ESC']} />
        </div>

        <div className="max-h-[55vh] overflow-y-auto p-2" role="listbox" aria-label="Command results">
          {results.length === 0 ? (
            <div className="flex flex-col items-center gap-2 px-6 py-12 text-center">
              <Command className="h-5 w-5 text-slate-700" aria-hidden="true" />
              <div className="font-mono text-[9px] font-bold tracking-[0.12em] text-slate-600">
                NO MATCHING COMMANDS
              </div>
            </div>
          ) : (
            results.map((command, index) => (
              <button
                key={command.id}
                type="button"
                role="option"
                aria-selected={index === activeIndex}
                onMouseEnter={() => setActiveIndex(index)}
                onClick={() => void execute(command)}
                className={cn(
                  'flex min-h-14 w-full items-center gap-3 rounded-lg px-3 text-left transition-colors motion-reduce:transition-none',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400',
                  index === activeIndex ? 'bg-white/5' : 'hover:bg-white/[0.03]',
                )}
              >
                <Command className="h-4 w-4 shrink-0 text-cyan-300" aria-hidden="true" />
                <span className="min-w-0 flex-1">
                  <span className="block text-xs font-medium text-slate-200">{command.label}</span>
                  <span className="mt-0.5 block truncate text-[10px] text-slate-600">
                    {command.description}
                  </span>
                </span>
                {command.shortcut && <KeyboardHint keys={[...command.shortcut]} />}
                <span className="font-mono text-[7px] font-bold uppercase tracking-[0.1em] text-slate-700">
                  {command.risk}
                </span>
              </button>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
