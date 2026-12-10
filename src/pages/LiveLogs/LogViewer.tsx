import { useEffect, useRef, useState } from 'react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { LogEntry } from './types';
import { Terminal, Copy, Check, ArrowDown } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { AwaitingTelemetry } from '../../components/ui/AwaitingTelemetry';

interface LogViewerProps {
  logs: LogEntry[];
  filter: string;
  isPolling?: boolean;
  sourceLabel?: string;
}

/**
 * Pure projector log viewer — renders only rows provided by parent (backend).
 * No synthetic/sample log generation.
 */
export function LogViewer({ logs, filter, isPolling = false, sourceLabel }: LogViewerProps) {
  const { showToast } = useStore();
  const [autoScroll, setAutoScroll] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [levelFilter, setLevelFilter] = useState('ALL');
  const scrollRef = useRef<HTMLDivElement>(null);

  const filtered = logs.filter((l) => {
    if (levelFilter !== 'ALL' && String(l.level).toUpperCase() !== levelFilter) return false;
    if (filter && !JSON.stringify(l).toLowerCase().includes(filter.toLowerCase())) return false;
    return true;
  });

  useEffect(() => {
    if (autoScroll && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [filtered.length, autoScroll]);

  const copyLine = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1200);
    } catch {
      showToast('Clipboard unavailable');
    }
  };

  const levelTone = (level: string) => {
    const l = String(level).toUpperCase();
    if (l === 'ERROR' || l === 'FATAL' || l === 'CRITICAL') return 'error' as const;
    if (l === 'WARN' || l === 'WARNING') return 'warning' as const;
    if (l === 'DEBUG' || l === 'TRACE') return 'default' as const;
    return 'cyan' as const;
  };

  return (
    <Card variant="glass" className="flex min-w-0 flex-col h-[480px] overflow-hidden p-0">
      <div className="flex flex-col gap-2 border-b border-slate-800/80 px-3 py-2 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 font-mono text-xs text-slate-300">
          <span className="flex shrink-0 items-center gap-2">
            <Terminal className="h-3.5 w-3.5 text-cyan-400" />
            <span className="whitespace-nowrap">LOG RECORDS</span>
          </span>
          <Badge size="sm" variant={isPolling ? 'cyan' : 'default'} className="shrink-0">
            {isPolling ? 'AUTO-REFRESH' : 'IDLE'}
          </Badge>
          {sourceLabel && (
            <span className="min-w-0 max-w-full basis-full truncate text-[10px] text-slate-400 xl:basis-auto" title={sourceLabel}>
              {sourceLabel}
            </span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-1.5 xl:shrink-0 xl:justify-end">
          {(['ALL', 'ERROR', 'WARN', 'INFO', 'DEBUG'] as const).map((lv) => (
            <button
              key={lv}
              type="button"
              onClick={() => setLevelFilter(lv)}
              className={`min-h-8 shrink-0 rounded border px-2 py-1 text-[10px] font-mono xl:min-h-0 xl:px-1.5 xl:py-0.5 ${
                levelFilter === lv
                  ? 'border-cyan-500/40 bg-cyan-500/10 text-cyan-300'
                  : 'border-slate-800 text-slate-500 hover:text-slate-300'
              }`}
            >
              {lv}
            </button>
          ))}
          <Button
            size="sm"
            variant="outline"
            onClick={() => setAutoScroll((v) => !v)}
            leftIcon={<ArrowDown className="w-3 h-3" />}
            className="min-h-8 shrink-0 text-[10px] xl:min-h-0"
          >
            {autoScroll ? 'Auto' : 'Pinned'}
          </Button>
        </div>
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto font-mono text-[11px] px-2 py-2 space-y-0.5">
        {filtered.length === 0 ? (
          <AwaitingTelemetry
            label="No log lines"
            detail="Backend returned no rows for this filter — not simulated"
            className="border-0 bg-transparent py-16"
          />
        ) : (
          filtered.map((log, idx) => {
            const id = String(log.id ?? idx);
            const ts = log.timestamp || log.time || '';
            const level = String(log.level || 'INFO').toUpperCase();
            const msg = String(log.message || log.msg || log.line || log.event_name || log.action || ('Structured log record · ' + Object.keys(log ?? {}).length + ' fields'));
            const line = `${ts} [${level}] ${msg}`;
            return (
              <div
                key={id}
                className="group flex flex-col gap-1 rounded px-1.5 py-1 hover:bg-white/[0.03] lg:flex-row lg:items-start lg:gap-2 lg:py-0.5"
              >
                <div className="flex shrink-0 items-center gap-2">
                  <span className="w-[70px] shrink-0 whitespace-nowrap text-slate-500">
                    {ts ? new Date(ts).toLocaleTimeString() : '—'}
                  </span>
                  <Badge size="sm" variant={levelTone(level)} className="shrink-0">
                    {level}
                  </Badge>
                </div>
                <div className="flex min-w-0 items-start gap-2 lg:flex-1">
                  <span className="min-w-0 flex-1 break-words [overflow-wrap:anywhere] text-slate-300">{msg}</span>
                  <button
                    type="button"
                    aria-label={`Copy log line ${id}`}
                    title="Copy log line"
                    className="inline-flex min-h-8 min-w-8 shrink-0 items-center justify-center rounded p-1 text-slate-500 opacity-100 hover:text-slate-300 focus-visible:opacity-100 lg:min-h-0 lg:min-w-0 lg:p-0 lg:opacity-0 lg:group-hover:opacity-100"
                    onClick={() => copyLine(id, line)}
                  >
                    {copiedId === id ? (
                      <Check className="w-3 h-3 text-emerald-400" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </Card>
  );
}
