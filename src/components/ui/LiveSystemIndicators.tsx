import React, { useState, useEffect } from 'react';
import { Activity, Radio, Cpu, ShieldCheck, Zap, Wifi } from 'lucide-react';
import { Badge } from './Badge';

// 1. Orbital Radar Ring
export function OrbitalRadarRing({ size = 40, label = 'eBPF' }: { size?: number; label?: string }) {
  const innerSize = Math.max(8, Math.round(size * 0.65));
  const dotSize = Math.max(4, Math.round(size * 0.18));
  
  return (
    <div className="relative flex items-center justify-center shrink-0 select-none" style={{ width: size, height: size }}>
      {/* Outer Cyan Glow Aura */}
      <div className="absolute inset-0 rounded-full bg-cyan-500/15 blur-sm animate-pulse" />

      {/* Outer Spinning Dash Ring */}
      <div className="absolute inset-0 rounded-full border-2 border-dashed border-cyan-400/80 animate-spin-slow shadow-[0_0_12px_rgba(6,182,212,0.6)]" />

      {/* Inner Reverse Dotted Ring */}
      <div className="absolute rounded-full border border-dotted border-sky-300 animate-spin-reverse shadow-[0_0_8px_rgba(56,189,248,0.5)]" style={{ width: innerSize, height: innerSize }} />

      {/* Center Live LED Core */}
      <div className="rounded-full bg-cyan-300 status-live shadow-[0_0_12px_#06b6d4]" style={{ width: dotSize, height: dotSize }} />

      {/* Orbiting Satellite Emerald Pulse */}
      <div className="absolute inset-0 animate-spin-slow">
        <div 
          className="rounded-full bg-emerald-400 absolute shadow-[0_0_8px_#10b981]" 
          style={{ 
            width: Math.max(5, Math.round(size * 0.16)), 
            height: Math.max(5, Math.round(size * 0.16)),
            top: `-${Math.round(size * 0.08)}px`,
            left: '50%',
            transform: 'translateX(-50%)'
          }} 
        />
      </div>
    </div>
  );
}

// 2. Quantum Equalizer Waveform
export function QuantumWaveform({ className = '' }: { className?: string }) {
  return (
    <div className={`flex items-end gap-0.5 h-3.5 px-1.5 py-0.5 rounded bg-slate-950/80 border border-slate-800/80 ${className}`}>
      <span className="w-1 rounded-full bg-cyan-400 waveform-bar-1" />
      <span className="w-1 rounded-full bg-emerald-400 waveform-bar-2" />
      <span className="w-1 rounded-full bg-sky-400 waveform-bar-3" />
      <span className="w-1 rounded-full bg-purple-400 waveform-bar-4" />
      <span className="w-1 rounded-full bg-cyan-300 waveform-bar-5" />
    </div>
  );
}

// 3. Subsystem Status Badge
export function SubsystemStatusBadge({
  name,
  latency = '1.2ms',
  status = 'LIVE',
}: {
  name: string;
  latency?: string;
  status?: string;
}) {
  return (
    <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-slate-900/90 border border-slate-800 font-mono text-[11px] shadow-sm">
      <OrbitalRadarRing size={22} />
      <span className="text-slate-200 font-bold tracking-tight">{name}</span>
      <span className="text-slate-600">|</span>
      <span className="text-cyan-400 font-semibold">{latency}</span>
      <QuantumWaveform />
    </div>
  );
}

// 4. Laser Scan Overlay
export function LaserScanOverlay() {
  return <div className="animate-laser-scan" />;
}

// 5. Global Live Telemetry Bar Component
export function LiveSystemTelemetryBar() {
  const [rps, setRps] = useState(42810);
  const [cpu, setCpu] = useState(18.4);
  const [ram, setRam] = useState(3.42);

  useEffect(() => {
    const interval = setInterval(() => {
      setRps((prev) => prev + Math.floor(Math.random() * 30) - 15);
      setCpu(Number((18 + Math.random() * 1.5).toFixed(1)));
      setRam(Number((3.4 + Math.random() * 0.08).toFixed(2)));
    }, 1500);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="w-full bg-slate-950/90 border-y border-white/5 px-4 py-2 flex flex-wrap items-center justify-between gap-3 font-mono text-xs text-slate-300 shadow-inner select-none">
      {/* Left: Active Live Nodes & Orbital Radar */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2.5">
          <OrbitalRadarRing size={28} />
          <span className="font-bold text-slate-100 uppercase text-[11px] tracking-wider">
            Kernel Edge Mesh
          </span>
        </div>
        <Badge variant="cyan" size="sm" liveDot className="text-[10px] py-0">
          32 NODES ACTIVE
        </Badge>
      </div>

      {/* Center: Live Waveform & Quantum Frequency Metrics */}
      <div className="hidden md:flex items-center gap-5 text-[11px]">
        <div className="flex items-center gap-2">
          <span className="text-slate-500">THROUGHPUT:</span>
          <span className="text-cyan-400 font-bold tabular-nums">{rps.toLocaleString()} req/s</span>
          <QuantumWaveform />
        </div>

        <span className="text-slate-800">|</span>

        <div className="flex items-center gap-2">
          <span className="text-slate-500">CPU LOAD:</span>
          <span className="text-emerald-400 font-bold tabular-nums">{cpu}%</span>
          <div className="w-12 h-1.5 rounded-full bg-slate-800 overflow-hidden">
            <div className="h-full bg-emerald-400 rounded-full transition-all duration-500" style={{ width: `${cpu * 2}%` }} />
          </div>
        </div>

        <span className="text-slate-800">|</span>

        <div className="flex items-center gap-2">
          <span className="text-slate-500">eBPF MEM:</span>
          <span className="text-purple-400 font-bold tabular-nums">{ram} GB / 32 GB</span>
        </div>
      </div>

      {/* Right: Security SPIFFE Tunnel State */}
      <div className="flex items-center gap-2 text-[11px]">
        <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
        <span className="text-slate-400 hidden sm:inline">SPIFFE mTLS 1.3:</span>
        <span className="text-emerald-400 font-bold uppercase text-[10px]">VERIFIED</span>
      </div>
    </div>
  );
}
