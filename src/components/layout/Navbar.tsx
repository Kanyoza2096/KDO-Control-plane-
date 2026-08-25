import { useStore } from '../../store/useStore';
import { PAGE_BY_ID, resolvePageId } from '../../pages/registry';
import { useWebSocket } from '../../hooks/useWebSocket';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { OrbitalRadarRing, QuantumWaveform } from '../ui/LiveSystemIndicators';
import { 
  Command, 
  Wifi, 
  WifiOff, 
  Bell, 
  Zap, 
  Layers,
  Smartphone
} from 'lucide-react';

export function Navbar() {
  const { setCommandPaletteOpen, emergencyGridScram, currentPage } = useStore();
  const { isConnected, latencyMs, isPaused, togglePause } = useWebSocket();

  const getPageTitle = (page: string) => {
    const id = resolvePageId(page);
    return PAGE_BY_ID[id]?.label || 'Control Plane';
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-[#0d111b]/80 backdrop-blur-md border-b border-white/5 px-4 md:px-6 py-3 flex items-center justify-between">
      {/* Brand & Current Location */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2.5">
          <OrbitalRadarRing size={44} />
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono font-bold tracking-wider text-sm text-white">KDO</span>
              <Badge variant="cyan" size="sm" liveDot className="hidden sm:inline-flex text-[10px] py-0.5 px-2.5 font-bold shadow-[0_0_12px_rgba(6,182,212,0.35)]">
                PWA ONLINE
              </Badge>
              <Badge variant="emerald" size="sm" liveDot className="hidden md:inline-flex text-[10px] py-0.5 px-2.5 font-bold shadow-[0_0_12px_rgba(16,185,129,0.3)]">
                eBPF MESH
              </Badge>
            </div>
            <p className="text-[11px] font-mono text-slate-400 hidden sm:block">
              {getPageTitle(currentPage)}
            </p>
          </div>
        </div>
      </div>

      {/* Center Telemetry Strip */}
      <div className="hidden lg:flex items-center gap-4 px-4 py-1.5 rounded-full bg-[#05060b]/90 border border-white/10 font-mono text-xs text-slate-300 shadow-inner">
        <div className="flex items-center gap-2">
          <span className="text-slate-500 font-semibold">FEED:</span>
          <button 
            onClick={togglePause}
            className="flex items-center gap-2 text-xs hover:text-white transition-colors cursor-pointer"
            title={isPaused ? "Resume Live Telemetry" : "Pause Live Telemetry"}
          >
            {isConnected ? (
              <Badge variant="emerald" size="sm" liveDot className="text-[10px] py-0.5 px-2 font-bold shadow-[0_0_10px_rgba(16,185,129,0.3)]">
                STREAMING
                <QuantumWaveform className="ml-1" />
              </Badge>
            ) : (
              <Badge variant="amber" size="sm" liveDot className="text-[10px] py-0.5 px-2 font-bold shadow-[0_0_10px_rgba(245,158,11,0.3)]">
                PAUSED
              </Badge>
            )}
          </button>
        </div>

        <span className="text-slate-700">|</span>

        <div className="flex items-center gap-1.5">
          <span className="text-slate-500 font-semibold">RTT:</span>
          <Badge variant="cyan" size="sm" className="text-[10px] py-0 px-2 font-bold tabular-nums shadow-[0_0_8px_rgba(6,182,212,0.25)]">
            {latencyMs}ms
          </Badge>
        </div>

        <span className="text-slate-700">|</span>

        <div className="flex items-center gap-1.5">
          <span className="text-slate-500 font-semibold">ORCHESTRATOR:</span>
          <Badge variant="emerald" size="sm" liveDot className="text-[10px] py-0.5 px-2.5 font-bold shadow-[0_0_10px_rgba(16,185,129,0.3)]">
            NOMINAL
          </Badge>
        </div>

        <span className="text-slate-700 hidden xl:inline">|</span>

        <div className="hidden xl:flex items-center gap-1.5">
          <span className="text-slate-500 font-semibold">SECURITY:</span>
          <Badge variant="purple" size="sm" liveDot className="text-[10px] py-0.5 px-2.5 font-bold shadow-[0_0_10px_rgba(168,85,247,0.3)]">
            SPIFFE mTLS
          </Badge>
        </div>
      </div>

      {/* Right Action Tools */}
      <div className="flex items-center gap-2 md:gap-3">
        {/* Command Palette Button */}
        <button
          onClick={() => setCommandPaletteOpen(true)}
          className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-cyan-500/30 text-xs font-mono text-slate-300 hover:text-white transition-all shadow-[0_0_10px_rgba(6,182,212,0.15)] group cursor-pointer"
        >
          <Command className="w-3.5 h-3.5 text-cyan-400 group-hover:scale-110 transition-transform" />
          <span className="hidden sm:inline">Commands</span>
          <kbd className="text-[10px] px-1.5 py-0.5 rounded bg-white/10 border border-white/10 text-slate-300">⌘K</kbd>
        </button>

        {/* WebSocket Connect Status Badge Button */}
        <button
          onClick={togglePause}
          className="cursor-pointer transition-transform hover:scale-105"
          title={isPaused ? "Connect Telemetry" : "Connected (Click to pause)"}
        >
          <Badge
            variant={isConnected ? "emerald" : "amber"}
            size="sm"
            liveDot
            className="text-[10px] py-1 px-2.5 font-bold shadow-[0_0_10px_rgba(16,185,129,0.25)]"
          >
            {isConnected ? (
              <span className="flex items-center gap-1">
                <Wifi className="w-3 h-3 text-emerald-400" />
                <span className="hidden sm:inline">LIVE BUS</span>
              </span>
            ) : (
              <span className="flex items-center gap-1">
                <WifiOff className="w-3 h-3 text-amber-400" />
                <span className="hidden sm:inline">OFFLINE</span>
              </span>
            )}
          </Badge>
        </button>

        {/* Emergency SCRAM Quick Button */}
        <Button
          variant="danger"
          size="sm"
          onClick={emergencyGridScram}
          leftIcon={<Zap className="w-3.5 h-3.5" />}
          className="text-xs px-2.5 sm:px-3 font-mono shadow-[0_0_12px_rgba(244,63,94,0.3)] animate-pulse"
        >
          <span className="hidden sm:inline">SCRAM</span>
        </Button>
      </div>
    </header>
  );
}

