import { useState, useEffect, useRef } from 'react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { LogEntry } from './types';
import { Terminal, Copy, Check, Play, Pause, Trash2, Download, ArrowDown, ShieldAlert } from 'lucide-react';
import { useStore } from '../../store/useStore';

interface LogViewerProps {
  logs: LogEntry[];
  filter: string;
}

const SAMPLE_SUBSYSTEMS = ['ebpf-xdp', 'tensorrt', 'thermal', 'crypto', 'net-buffer', 'mesh', 'wasm-vm', 'spiffe-auth'];
const SAMPLE_NODES = ['us-east-01', 'us-west-02', 'eu-central-01', 'ap-southeast-01', 'cryo-b-02'];
const SAMPLE_MESSAGES = [
  'eBPF XDP hook processed 14,200 packets in 0.8ms',
  'TensorRT-LLM inference latency token time: 1.2ms',
  'Coolant manifold pressure steady at 4.2 bar',
  'ECDSA signature generated for RFC-702 ballot',
  'SYN burst throttled on socket buffer 0x4a',
  'Peer consensus heartbeat synchronized across 128 nodes',
  'WASM micro-vm sandbox isolated memory block 0x8f2a',
  'SPIFFE SVID mTLS certificate renewed for cluster 0x3',
];

export function LogViewer({ logs: initialLogs, filter }: LogViewerProps) {
  const { showToast } = useStore();
  const [logs, setLogs] = useState<LogEntry[]>(initialLogs);
  const [isPaused, setIsPaused] = useState(false);
  const [autoScroll, setAutoScroll] = useState(true);
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [selectedLevelFilter, setSelectedLevelFilter] = useState('ALL');
  const scrollRef = useRef<HTMLDivElement>(null);

  // Live streaming log simulation interval
  useEffect(() => {
    if (isPaused) return;

    const interval = setInterval(() => {
      const now = new Date();
      const timeStr = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}:${now.getSeconds().toString().padStart(2, '0')}.${now.getMilliseconds().toString().padStart(3, '0')}`;
      
      const levels: Array<'INFO' | 'DEBUG' | 'WARN' | 'ERROR'> = ['INFO', 'INFO', 'DEBUG', 'WARN', 'ERROR'];
      const randomLevel = levels[Math.floor(Math.random() * levels.length)];
      const randomSubsystem = SAMPLE_SUBSYSTEMS[Math.floor(Math.random() * SAMPLE_SUBSYSTEMS.length)];
      const randomNode = SAMPLE_NODES[Math.floor(Math.random() * SAMPLE_NODES.length)];
      const randomMsg = SAMPLE_MESSAGES[Math.floor(Math.random() * SAMPLE_MESSAGES.length)];

      const newEntry: LogEntry = {
        ts: timeStr,
        level: randomLevel,
        node: randomNode,
        subsystem: randomSubsystem,
        msg: randomMsg,
      };

      setLogs((prev) => [...prev.slice(-499), newEntry]);
    }, 1200);

    return () => clearInterval(interval);
  }, [isPaused]);

  // Auto scroll
  useEffect(() => {
    if (autoScroll && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [logs, autoScroll]);

  const filteredLogs = logs.filter((l) => {
    if (selectedLevelFilter !== 'ALL' && l.level !== selectedLevelFilter) return false;
    if (!filter) return true;
    const f = filter.toLowerCase();
    return (
      l.msg.toLowerCase().includes(f) ||
      l.node.toLowerCase().includes(f) ||
      l.level.toLowerCase().includes(f) ||
      l.subsystem.toLowerCase().includes(f)
    );
  });

  const copyLog = (msg: string, idx: number) => {
    navigator.clipboard.writeText(msg);
    setCopiedId(idx);
    showToast('Log entry copied to clipboard');
    setTimeout(() => setCopiedId(null), 2000);
  };

  const exportLogsJson = () => {
    const blob = new Blob([JSON.stringify(filteredLogs, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `terminal-logs-${Date.now()}.json`;
    a.click();
    showToast(`Exported ${filteredLogs.length} log entries to JSON`);
  };

  return (
    <Card variant="glass" className="p-4 space-y-3 font-mono text-xs h-full flex flex-col">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/5 pb-3">
        <div className="flex items-center gap-2">
          <Terminal className="w-4 h-4 text-cyan-400" />
          <span className="font-bold text-slate-200 uppercase tracking-wider text-xs">
            Virtualized Kernel Stream Observer ({filteredLogs.length} events)
          </span>
          <Badge variant={isPaused ? 'warning' : 'success'} size="sm" liveDot={!isPaused}>
            {isPaused ? 'PAUSED' : 'STREAMING'}
          </Badge>
        </div>

        {/* Console Controls */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <div className="flex items-center gap-1 bg-slate-900/80 p-1 rounded-lg border border-slate-800">
            {['ALL', 'INFO', 'DEBUG', 'WARN', 'ERROR'].map((lvl) => (
              <button
                key={lvl}
                onClick={() => setSelectedLevelFilter(lvl)}
                className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer transition-colors ${
                  selectedLevelFilter === lvl
                    ? 'bg-cyan-500 text-slate-950'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>

          <Button
            size="sm"
            variant={isPaused ? 'cyber' : 'secondary'}
            onClick={() => setIsPaused(!isPaused)}
            leftIcon={isPaused ? <Play className="w-3 h-3 text-emerald-400" /> : <Pause className="w-3 h-3 text-amber-400" />}
          >
            {isPaused ? 'Resume' : 'Pause'}
          </Button>

          <Button
            size="sm"
            variant="ghost"
            onClick={() => setAutoScroll(!autoScroll)}
            className={autoScroll ? 'text-cyan-400' : 'text-slate-500'}
            title="Toggle Auto-scroll"
          >
            <ArrowDown className="w-3.5 h-3.5" />
          </Button>

          <Button size="sm" variant="ghost" onClick={exportLogsJson} title="Export JSON">
            <Download className="w-3.5 h-3.5" />
          </Button>

          <Button size="sm" variant="ghost" onClick={() => setLogs([])} title="Clear Buffer">
            <Trash2 className="w-3.5 h-3.5 text-rose-400" />
          </Button>
        </div>
      </div>

      <div
        ref={scrollRef}
        className="space-y-1.5 p-3 rounded-xl bg-slate-950/95 border border-slate-800/80 flex-1 min-h-[400px] max-h-[550px] overflow-y-auto font-mono text-xs select-text shadow-inner"
      >
        {filteredLogs.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-slate-500 py-12">
            <ShieldAlert className="w-8 h-8 mb-2 opacity-40" />
            <span>No log entries match the active filter criteria.</span>
          </div>
        ) : (
          filteredLogs.map((l, idx) => (
            <div
              key={idx}
              className="flex items-start justify-between gap-2 hover:bg-white/5 p-1 rounded transition-colors group text-[11px]"
            >
              <div className="flex items-start gap-2 flex-wrap sm:flex-nowrap">
                <span className="text-slate-500 text-[10px] shrink-0 font-mono">{l.ts}</span>
                <span
                  className={`px-1.5 py-0.2 rounded text-[9px] shrink-0 font-bold tracking-wider ${
                    l.level === 'ERROR'
                      ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                      : l.level === 'WARN'
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                      : l.level === 'DEBUG'
                      ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30'
                      : 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
                  }`}
                >
                  {l.level}
                </span>
                <span className="text-slate-400 text-[10px] shrink-0 font-medium">[{l.node}]</span>
                <span className="text-cyan-400/80 text-[10px] shrink-0">({l.subsystem})</span>
                <span className="text-slate-200 break-all">{l.msg}</span>
              </div>

              <button
                onClick={() => copyLog(l.msg, idx)}
                className="opacity-0 group-hover:opacity-100 transition-opacity p-1 text-slate-400 hover:text-slate-200 shrink-0 cursor-pointer"
                title="Copy entry"
              >
                {copiedId === idx ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
              </button>
            </div>
          ))
        )}
      </div>
    </Card>
  );
}
