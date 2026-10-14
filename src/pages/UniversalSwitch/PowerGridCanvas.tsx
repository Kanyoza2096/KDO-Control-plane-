import { motion } from 'motion/react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { useStore } from '../../store/useStore';
import { Zap, Activity } from 'lucide-react';

export function PowerGridCanvas() {
  const { switches, toggleSwitch } = useStore();

  return (
    <Card className="h-full justify-between" glow="amber">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <Zap className="w-4 h-4 text-amber-400" />
          <h2 className="text-sm font-bold font-mono text-white tracking-wide uppercase">
            High-Voltage Power Distribution Schematic
          </h2>
        </div>
        <Badge variant="warning" size="sm" liveDot>
          60.00 HZ · SIMULATION
        </Badge>
      </div>

      {/* Interactive Schematic Diagram */}
      <div className="relative w-full h-[320px] rounded-2xl bg-[#080c16] border border-slate-800/90 p-4 flex flex-col justify-between overflow-hidden cyber-grid">
        {/* Top Bus Bar */}
        <div className="relative flex items-center justify-between px-6 py-2 rounded-xl bg-slate-900/90 border border-slate-700/80 font-mono text-xs text-amber-300">
          <span className="font-bold">MAIN FEEDER BUS (13.8kV - 48.0kV)</span>
          <span className="text-emerald-400 font-semibold">HARMONIC PHASE LOCK: SIMULATION</span>
        </div>

        {/* Dynamic Connected Lines & Switch Nodes */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 my-2 z-10">
          {switches.map((sw) => {
            const isActive = sw.state === 'active';
            return (
              <motion.div
                key={sw.id}
                whileHover={{ scale: 1.02 }}
                onClick={() => toggleSwitch(sw.id)}
                className={`p-3 rounded-xl border text-xs font-mono transition-all cursor-pointer select-none ${
                  isActive
                    ? 'bg-amber-950/30 border-amber-500/50 shadow-[0_0_15px_rgba(245,158,11,0.15)]'
                    : 'bg-slate-900/60 border-slate-800 opacity-60'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="font-bold text-slate-200 truncate">{sw.name}</span>
                  <span className={`w-2 h-2 rounded-full ${isActive ? 'bg-amber-400 status-live' : 'bg-slate-600'}`} />
                </div>
                <div className="text-[11px] text-slate-400 space-y-0.5">
                  <div>VOLTS: <strong className="text-amber-300">{sw.voltageKv} kV</strong></div>
                  <div>LOAD: <strong className="text-slate-200">{sw.loadCurrentA} A</strong></div>
                </div>
                <div className="mt-2 pt-1 border-t border-slate-800 flex justify-between items-center text-[10px]">
                  <span className="text-slate-500">{sw.gridZone}</span>
                  <span className={`font-bold ${isActive ? 'text-amber-400' : 'text-slate-500'}`}>
                    {isActive ? 'CLOSED' : 'OPEN / TRIP'}
                  </span>
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Bottom Cryo Bus Bar */}
        <div className="relative flex items-center justify-between px-6 py-2 rounded-xl bg-slate-900/90 border border-slate-700/80 font-mono text-xs text-cyan-300">
          <span className="font-bold">CRYO SUPERCONDUCTING RETURN BUS</span>
          <span className="text-cyan-400 font-semibold">HELIUM COOLING: SIMULATION</span>
        </div>
      </div>

      <div className="pt-2 border-t border-slate-800 text-[11px] font-mono text-slate-400 flex items-center justify-between">
        <span>CLICK ANY BREAKER NODE TO TRIP / ENERGIZE CIRCUIT</span>
        <span className="text-amber-400 font-bold">FAILOVER HOT-STANDBY: ARMED</span>
      </div>
    </Card>
  );
}
