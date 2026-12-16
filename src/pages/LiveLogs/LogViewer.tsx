import { useEffect, useRef, useState } from 'react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { LogEntry } from './types';
import { Terminal, Copy, Check, ArrowDown } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { AwaitingTelemetry } from '../../components/ui/AwaitingTelemetry';
import { describeActivityType } from '../../lib/activityLanguage';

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
    <Card variant="glass" className="flex flex-col h-[480px] overflow-hidden">
      <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-slate-800/80">
        <div className="flex items-center gap-2 font-mono text-xs text-slate-300">
          <Terminal className="w-3.5 h-3.5 text-cyan-400" />
          LOG RECORDS
          <Badge size="sm" variant={isPolling ? 'cyan' : 'default'}>
            {isPolling ? 'AUTO-REFRESH' : 'IDLE'}
          </Badge>
          {sourceLabel && (
            <span className="text-[10px] text-slate-600">{sourceLabel}</span>
          )}
        </div>
        <div className="flex items-center gap-1.5">
          {(['ALL', 'ERROR', 'WARN', 'INFO', 'DEBUG'] as const).map((lv) => (
            <button
              key={lv}
              type="button"
              onClick={() => setLevelFilter(lv)}
              className={`px-1.5 py-0.5 rounded text-[10px] font-mono border ${
                levelFilter === lv
                  ? 'border-cyan-500/40 text-cyan-300 bg-cyan-500/10'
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
            className="text-[10px]"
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
            const rawMessage = String(log.message || log.msg || log.line || log.event_name || log.action || ('Structured log record · ' + Object.keys(log ?? {}).length + ' fields'));
            const msg = /^[a-z][a-z0-9]*(?:[._][a-z0-9_-]+)+$/.test(rawMessage) ? describeActivityType(rawMessage) : rawMessage;
            const line = `${ts} [${level}] ${msg}`;
            return (
              <div
                key={id}
                className="group flex items-start gap-2 rounded px-1.5 py-0.5 hover:bg-white/[0.03]"
              >
                <span className="text-slate-600 shrink-0 whitespace-nowrap w-[70px] truncate">
                  {ts ? new Date(ts).toLocaleTimeString() : '—'}
                </span>
                <Badge size="sm" variant={levelTone(level)} className="shrink-0">
                  {level}
                </Badge>
                <span className="text-slate-300 break-words flex-1">{msg}</span>
                <button
                  type="button"
                  className="opacity-0 group-hover:opacity-100 text-slate-500 hover:text-slate-300"
                  onClick={() => copyLine(id, line)}
                >
                  {copiedId === id ? (
                    <Check className="w-3 h-3 text-emerald-400" />
                  ) : (
                    <Copy className="w-3 h-3" />
                  )}
                </button>
              </div>
            );
          })
        )}
      </div>
    </Card>
  );
}
