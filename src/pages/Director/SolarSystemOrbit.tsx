import { motion } from 'motion/react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { useStore } from '../../store/useStore';
import { Radio, Zap } from 'lucide-react';

export function SolarSystemOrbit() {
  const { subsystems, selectedSubsystem, setSelectedSubsystem } = useStore();

  return (
    <Card className="h-full justify-between" glow="cyan">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <Radio className="w-4 h-4 text-cyan-400" />
          <h2 className="text-sm font-bold font-mono text-white tracking-wide uppercase">
            Orbital System Topology
          </h2>
        </div>
        <Badge variant="cyan" size="sm" liveDot>
          5 NODES ORBITING
        </Badge>
      </div>

      {/* Orbital Graphic Stage */}
      <div className="relative w-full h-[320px] flex items-center justify-center overflow-hidden rounded-2xl bg-[#060911] border border-slate-800/80 cyber-grid">
        {/* Center Sun / Meta Core */}
        <div className="relative z-10 flex flex-col items-center justify-center">
          <motion.div
            animate={{ scale: [1, 1.1, 1], rotate: 360 }}
            transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
            className="w-14 h-14 rounded-full bg-gradient-to-tr from-cyan-500 via-sky-400 to-indigo-500 flex items-center justify-center shadow-[0_0_40px_rgba(6,182,212,0.6)] cursor-pointer"
          >
            <Zap className="w-6 h-6 text-white" />
          </motion.div>
          <span className="text-[10px] font-mono font-bold text-cyan-300 mt-1 uppercase tracking-widest">
            META-CORE
          </span>
        </div>

        {/* Orbit Rings & Satellites */}
        {subsystems.map((sub, idx) => {
          const isSelected = selectedSubsystem?.id === sub.id;
          const orbitDiameter = 80 + idx * 52;
          const animDuration = 12 + idx * 6;

          return (
            <div
              key={sub.id}
              className="absolute rounded-full border pointer-events-none flex items-center justify-center"
              style={{
                width: orbitDiameter,
                height: orbitDiameter,
                borderColor: isSelected
                  ? 'rgba(56, 189, 248, 0.6)'
                  : 'rgba(148, 163, 184, 0.12)',
              }}
            >
              {/* Rotating Node along ring */}
              <motion.div
                className="w-full h-full relative"
                animate={{ rotate: 360 }}
                transition={{
                  duration: animDuration,
                  repeat: Infinity,
                  ease: 'linear',
                }}
              >
                <div
                  onClick={() => setSelectedSubsystem(sub)}
                  className={`pointer-events-auto absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 w-7 h-7 rounded-xl flex items-center justify-center font-mono text-[9px] font-bold cursor-pointer transition-all duration-200 ${
                    isSelected
                      ? 'bg-cyan-400 text-black shadow-[0_0_20px_rgba(6,182,212,0.9)] scale-125 ring-2 ring-white'
                      : sub.status === 'warning'
                      ? 'bg-amber-500 text-black shadow-[0_0_15px_rgba(245,158,11,0.6)]'
                      : 'bg-slate-800 text-slate-200 border border-slate-600 hover:scale-110 hover:border-cyan-400'
                  }`}
                  title={`${sub.name} (${sub.code})`}
                >
                  {sub.code.split('-')[0]}
                </div>
              </motion.div>
            </div>
          );
        })}
      </div>

      <div className="pt-2 border-t border-slate-800 text-[11px] font-mono text-slate-400 flex items-center justify-between">
        <span>CLICK NODE TO INSPECT SUBSYSTEM TELEMETRY</span>
        <span className="text-cyan-400 font-bold">
          SELECTED: {selectedSubsystem?.name || 'NONE'}
        </span>
      </div>
    </Card>
  );
}
