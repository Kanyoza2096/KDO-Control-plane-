import type { UIEvent } from 'react';
import {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Activity, CircleDot, Search } from 'lucide-react';
import { cn } from '../../lib/utils';
import { describeFieldValue } from '../../lib/activityLanguage';
import { calculateVirtualWindow } from '../../lib/virtualWindow';
import {
  selectFilteredEvidence,
  useEvidenceTimelineStore,
  type EvidenceKind,
} from '../../store/useEvidenceTimelineStore';

const ROW_HEIGHT = 82;
const OVERSCAN = 10;

const FILTERS: EvidenceKind[] = [
  'event',
  'telemetry',
  'command',
  'decision',
  'evidence',
  'trace',
  'actor',
];

const Row = memo(function Row({
  id,
  kind,
  title,
  summary,
  occurredAt,
  selected,
  onSelect,
}: {
  id: string;
  kind: EvidenceKind;
  title: string;
  summary: string;
  occurredAt: string;
  selected: boolean;
  onSelect: (id: string) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onSelect(id)}
      aria-pressed={selected}
      className={cn(
        'absolute left-0 right-0 flex h-[82px] items-center gap-3 border-b border-white/5 px-4 text-left transition',
        selected ? 'bg-cyan-400/[0.045]' : 'hover:bg-white/[0.02]',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-cyan-400',
      )}
    >
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.02]">
        <Activity className="h-4 w-4 text-slate-500" aria-hidden="true" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="font-mono text-[8px] font-bold tracking-[0.12em] text-cyan-300">
            {describeFieldValue('type', kind)}
          </span>
          <span className="ml-auto shrink-0 font-mono text-[8px] text-slate-700">
            {occurredAt}
          </span>
        </div>
        <div className="mt-1 truncate text-xs font-semibold text-slate-200">{title}</div>
        <div className="mt-1 truncate text-[11px] text-slate-600">{summary}</div>
      </div>
    </button>
  );
});

export function VirtualizedEvidenceTimeline() {
  const viewportRef = useRef<HTMLDivElement>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [viewportHeight, setViewportHeight] = useState(520);

  const items = useEvidenceTimelineStore(selectFilteredEvidence);
  const selectedId = useEvidenceTimelineStore((state) => state.selectedId);
  const query = useEvidenceTimelineStore((state) => state.query);
  const setQuery = useEvidenceTimelineStore((state) => state.setQuery);
  const select = useEvidenceTimelineStore((state) => state.select);
  const activeKinds = useEvidenceTimelineStore((state) => state.activeKinds);
  const toggleKind = useEvidenceTimelineStore((state) => state.toggleKind);

  useEffect(() => {
    const element = viewportRef.current;
    if (!element || typeof ResizeObserver === 'undefined') return;

    const observer = new ResizeObserver(([entry]) => {
      setViewportHeight(Math.max(240, Math.floor(entry.contentRect.height)));
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const virtual = useMemo(
    () => calculateVirtualWindow(items.length, ROW_HEIGHT, viewportHeight, scrollTop, OVERSCAN),
    [items.length, viewportHeight, scrollTop],
  );

  const visible = useMemo(
    () => items.slice(virtual.startIndex, virtual.endIndex + 1),
    [items, virtual.startIndex, virtual.endIndex],
  );

  const handleScroll = useCallback((event: UIEvent<HTMLDivElement>) => {
    setScrollTop(event.currentTarget.scrollTop);
  }, []);

  const handleSelect = useCallback((id: string) => {
    select(id);
  }, [select]);

  return (
    <section className="rounded-2xl border border-white/10 bg-[#080c14]">
      <header className="border-b border-white/10 p-4">
        <div className="flex items-center gap-2 font-mono text-[9px] font-bold tracking-[0.18em] text-cyan-300">
          <Activity className="h-3.5 w-3.5" aria-hidden="true" />
          Evidence activity
        </div>

        <label className="relative mt-3 block">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-600" aria-hidden="true" />
          <span className="sr-only">Search evidence</span>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="h-10 w-full rounded-xl border border-white/10 bg-black/20 pl-9 pr-3 font-mono text-xs text-slate-200 outline-none placeholder:text-slate-700 focus:border-cyan-400/40 focus:ring-2 focus:ring-cyan-400/10"
            placeholder="Search high-volume evidence…"
          />
        </label>

        <div className="mt-2 flex gap-1 overflow-x-auto">
          {FILTERS.map((kind) => (
            <button
              key={kind}
              type="button"
              aria-pressed={activeKinds.includes(kind)}
              onClick={() => toggleKind(kind)}
              className={cn(
                'min-h-8 shrink-0 rounded-lg border px-2 font-mono text-[8px] font-bold',
                activeKinds.includes(kind)
                  ? 'border-cyan-400/20 bg-cyan-400/[0.05] text-cyan-200'
                  : 'border-white/5 text-slate-700',
              )}
            >
              {kind.toUpperCase()}
            </button>
          ))}
        </div>
      </header>

      <div
        ref={viewportRef}
        onScroll={handleScroll}
        className="h-[520px] overflow-auto overscroll-contain"
      >
        {items.length === 0 ? (
          <div className="flex h-full items-center justify-center text-center">
            <div>
              <CircleDot className="mx-auto h-6 w-6 text-slate-700" aria-hidden="true" />
              <p className="mt-2 font-mono text-[9px] tracking-[0.12em] text-slate-600">
                No matching records
              </p>
            </div>
          </div>
        ) : (
          <div
            className="relative w-full"
            style={{ height: virtual.totalHeight }}
          >
            <div
              className="absolute left-0 right-0"
              style={{ transform: `translateY(${virtual.offsetTop}px)` }}
            >
              {visible.map((item) => (
                <Row
                  key={item.id}
                  id={item.id}
                  kind={item.kind}
                  title={item.title}
                  summary={item.summary}
                  occurredAt={new Date(item.occurredAt).toLocaleTimeString()}
                  selected={item.id === selectedId}
                  onSelect={handleSelect}
                />
              ))}
            </div>
          </div>
        )}
      </div>

      <footer className="border-t border-white/10 px-4 py-3 font-mono text-[8px] text-slate-700">
        {items.length.toLocaleString()} records available · showing {visible.length.toLocaleString()} on screen
      </footer>
    </section>
  );
}
