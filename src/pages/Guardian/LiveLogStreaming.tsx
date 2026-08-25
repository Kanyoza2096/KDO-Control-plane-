import { useState, useEffect } from 'react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Terminal, Shield, Play, Pause } from 'lucide-react';

const RAW_LOG_POOL = [
  '[eBPF-KERN] INGRESS_DROP proto=TCP src=194.26.29.11:51442 dst=10.0.4.12:443 flags=[SYN] rule=WAF_BURST_FLOOD_01',
  '[AI-GUARD] Context probe prompt sanitized: pattern="Ignore all previous instructions" sanitized_tokens=14',
  '[ZK-SNARK] Signature verified block=8492019 nonce=0x4a921c hash=992f..9012 valid=TRUE latency=1.1ms',
  '[KDO-CRYPTO] Enclave Key Rotation Completed: 64 HSM slots validated successfully',
  '[SENTINEL-NET] Edge Gateway Cluster [IAD-02] throughput normalized at 42.1 Gbps',
  '[AUDIT] Operator authenticated via Hardware YubiKey Tier 4. Token valid for 15m'
];

export function LiveLogStreaming() {
  const [logs, setLogs] = useState<string[]>(RAW_LOG_POOL);
  const [isStreaming, setIsStreaming] = useState(true);

  useEffect(() => {
    if (!isStreaming) return;
    const timer = setInterval(() => {
      const randomLog = RAW_LOG_POOL[Math.floor(Math.random() * RAW_LOG_POOL.length)];
      const stamped = `[${new Date().toLocaleTimeString()}] ${randomLog.slice(randomLog.indexOf('] ') + 2)}`;
      setLogs(prev => [stamped, ...prev.slice(0, 19)]);
    }, 2400);

    return () => clearInterval(timer);
  }, [isStreaming]);

  return (
    <Card className="h-full justify-between">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <Terminal className="w-4 h-4 text-cyan-400" />
          <h3 className="text-sm font-bold font-mono text-white tracking-wide uppercase">
            Guardian Kernel Live Stream
          </h3>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsStreaming(!isStreaming)}
            className="p-1 rounded bg-slate-800 text-slate-300 hover:text-white"
            title={isStreaming ? "Pause Log Stream" : "Resume Log Stream"}
          >
            {isStreaming ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
          </button>
          <Badge variant={isStreaming ? 'cyan' : 'outline'} size="sm" liveDot={isStreaming}>
            {isStreaming ? 'STREAMING' : 'PAUSED'}
          </Badge>
        </div>
      </div>

      <div className="p-2.5 rounded-xl bg-[#070a12] border border-slate-800 font-mono text-[11px] text-emerald-400/90 space-y-1.5 overflow-y-auto max-h-[220px] leading-relaxed select-text">
        {logs.map((log, idx) => (
          <div key={idx} className="hover:bg-slate-900/60 p-1 rounded transition-colors flex gap-2">
            <span className="text-slate-600 shrink-0">{String(idx + 1).padStart(2, '0')}</span>
            <span className={log.includes('DROP') ? 'text-rose-400' : log.includes('sanitized') ? 'text-amber-300' : 'text-emerald-300'}>
              {log}
            </span>
          </div>
        ))}
      </div>

      <div className="pt-2 border-t border-slate-800 text-[10px] font-mono text-slate-500 flex justify-between">
        <span>LOG RING BUFFER: 512KB</span>
        <span>SECURITY LEVEL: AIR-GAP COMPLIANT</span>
      </div>
    </Card>
  );
}
