import { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Keyboard, X } from 'lucide-react';
import { useOperatorWorkspaceStore } from '../../store/useOperatorWorkspaceStore';
import { useStore } from '../../store/useStore';

interface ShortcutGroup {
  title: string;
  items: Array<{ keys: string[]; label: string; detail: string }>;
}

const GROUPS: ShortcutGroup[] = [
  {
    title: 'Command & Navigation',
    items: [
      { keys: ['⌘', 'K'], label: 'Command Deck', detail: 'Fuzzy search routes, governed commands, and authority previews' },
      { keys: ['Ctrl', '⇧', 'I'], label: 'Operator Inspector', detail: 'Inspect current surface posture, sync age, and shortcuts' },
      { keys: ['Ctrl', '⇧', 'E'], label: 'Investigation Workspace', detail: 'Open evidence lineage & correlation workbench' },
      { keys: ['?'], label: 'Shortcut Matrix', detail: 'Toggle this keyboard command reference' },
    ],
  },
  {
    title: 'Density & Viewport',
    items: [
      { keys: ['Ctrl', '\\'], label: 'Focus Mode', detail: 'Collapse surrounding chrome to maximize active cockpit' },
      { keys: ['Alt', '1'], label: 'Comfortable Density', detail: 'Balanced reading spacing for general triage' },
      { keys: ['Alt', '2'], label: 'Compact Density', detail: 'High-density instrumentation for multi-panel workflows' },
      { keys: ['Alt', '3'], label: 'Wallboard Density', detail: 'Expanded NOC telemetry spacing' },
    ],
  },
  {
    title: 'Palette & Modal Controls',
    items: [
      { keys: ['↑', '↓'], label: 'Move Selection', detail: 'Step through commands or navigation destinations' },
      { keys: ['Tab'], label: 'Cycle Plane Filter', detail: 'Filter command deck by Govern, Observe, Emergency, or Navigate' },
      { keys: ['↵'], label: 'Execute / Navigate', detail: 'Dispatch governed command review or open route' },
      { keys: ['Esc'], label: 'Dismiss Surface', detail: 'Close active palette, drawer, or modal' },
    ],
  },
];

export function ShortcutMatrixModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const setDensity = useOperatorWorkspaceStore((s) => s.setDensity);
  const toggleFocusMode = useOperatorWorkspaceStore((s) => s.toggleFocusMode);
  const toggleInspector = useOperatorWorkspaceStore((s) => s.toggleInspector);
  const setCommandPaletteOpen = useStore((s) => s.setCommandPaletteOpen);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isEditable = target
        && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable);

      if ((event.ctrlKey || event.metaKey) && event.key === '\\') {
        event.preventDefault();
        toggleFocusMode();
        return;
      }
      if ((event.ctrlKey || event.metaKey) && event.shiftKey && event.key.toLowerCase() === 'i') {
        event.preventDefault();
        toggleInspector();
        return;
      }
      if (event.altKey && !event.ctrlKey && !event.metaKey) {
        if (event.key === '1') {
          event.preventDefault();
          setDensity('comfortable');
          return;
        }
        if (event.key === '2') {
          event.preventDefault();
          setDensity('compact');
          return;
        }
        if (event.key === '3') {
          event.preventDefault();
          setDensity('wallboard');
          return;
        }
      }
      if (event.key === 'Escape' && open) {
        event.preventDefault();
        onClose();
        return;
      }
      if (!isEditable && event.key === '?' && !event.ctrlKey && !event.metaKey) {
        event.preventDefault();
        if (open) {
          onClose();
        } else {
          setCommandPaletteOpen(false);
          window.dispatchEvent(new CustomEvent('kdo:toggle-shortcuts'));
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose, setDensity, toggleFocusMode, toggleInspector, setCommandPaletteOpen]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/75 backdrop-blur-md"
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Keyboard shortcut matrix"
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ type: 'spring', stiffness: 380, damping: 30 }}
            className="kdo-shortcut-modal relative z-10 w-full max-w-3xl overflow-hidden"
          >
            <header className="kdo-shortcut-modal__head">
              <div className="flex items-center gap-3">
                <div className="kdo-shortcut-modal__icon">
                  <Keyboard className="h-4 w-4 text-cyan-300" aria-hidden="true" />
                </div>
                <div>
                  <span className="kdo-shortcut-modal__eyebrow">OPERATOR ERGONOMICS</span>
                  <h2>Keyboard Command Matrix</h2>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close keyboard shortcuts"
                className="kdo-icon-button"
              >
                <X className="h-4 w-4" />
              </button>
            </header>

            <div className="kdo-shortcut-modal__grid">
              {GROUPS.map((group) => (
                <section key={group.title} className="kdo-shortcut-group">
                  <h3>{group.title}</h3>
                  <div className="kdo-shortcut-list">
                    {group.items.map((item) => (
                      <div key={item.label} className="kdo-shortcut-row">
                        <div className="min-w-0">
                          <strong>{item.label}</strong>
                          <small>{item.detail}</small>
                        </div>
                        <div className="kdo-shortcut-keys">
                          {item.keys.map((key) => (
                            <kbd key={key}>{key}</kbd>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              ))}
            </div>

            <footer className="kdo-shortcut-modal__foot">
              <span>Press <kbd>?</kbd> anytime outside text inputs to toggle this matrix</span>
              <span>Client navigation helpers only · server authority unchanged</span>
            </footer>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
