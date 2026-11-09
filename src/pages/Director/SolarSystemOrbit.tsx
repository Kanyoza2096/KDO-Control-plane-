import { motion } from 'motion/react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { AwaitingTelemetry } from '../../components/ui/AwaitingTelemetry';
import { useStore } from '../../store/useStore';
import { Radio, Zap } from 'lucide-react';

/**
 * Visual map of director subsystems from store.
 * Empty store → honest empty state (not a fixed decorative node count).
 */
export function SolarSystemOrbit({ filterQuery = '' }: { filterQuery?: string }) {
  const subsystems = useStore((s) => s.subsystems);
  const selectedSubsystem = useStore((s) => s.selectedSubsystem);
  const setSelectedSubsystem = useStore((s) => s.setSelectedSubsystem);
  const visibleSubsystems = subsystems.filter((sub) => `${sub.name} ${sub.code} ${sub.status}`.toLowerCase().includes(filterQuery.trim().toLowerCase()));

  return (
    <Card className="h-full justify-between" glow={subsystems.length ? 'cyan' : 'none'}>
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <Radio className="w-4 h-4 text-cyan-400" />
          <h2 className="text-sm font-bold font-mono text-white tracking-wide uppercase">
            Director topology
          </h2>
        </div>
        <Badge variant={visibleSubsystems.length ? 'cyan' : 'default'} size="sm" liveDot={subsystems.length > 0}>
          {visibleSubsystems.length ? `${visibleSubsystems.length} / ${subsystems.length} NODES` : 'NO MATCHING NODES'}
        </Badge>
      </div>

      {visibleSubsystems.length === 0 ? (
        <AwaitingTelemetry
          label={subsystems.length ? "No matching subsystems" : "No subsystems"}
          detail={subsystems.length ? "Adjust the search to reveal other backend-reported nodes." : "Director status has not reported nodes — not a decorative solar system"}
          className="border-0 bg-transparent py-16"
        />
      ) : (
        <div className="relative w-full h-[320px] flex items-center justify-center overflow-hidden rounded-2xl bg-[#060911] border border-slate-800/80">
          <div className="relative z-10 flex flex-col items-center justify-center">
            <motion.div
              animate={{ scale: [1, 1.08, 1] }}
              transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
              className="w-14 h-14 rounded-full bg-gradient-to-tr from-cyan-500 via-sky-400 to-indigo-500 flex items-center justify-center shadow-[0_0_40px_rgba(6,182,212,0.45)]"
            >
              <Zap className="w-6 h-6 text-white" />
            </motion.div>
            <span className="text-[10px] font-mono font-bold text-cyan-300 mt-1 uppercase tracking-widest">
              DIRECTOR
            </span>
          </div>

          {visibleSubsystems.map((sub, idx) => {
            const isSelected = selectedSubsystem?.id === sub.id;
            const orbitDiameter = 80 + idx * 52;
            const animDuration = 14 + idx * 5;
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
                <motion.button
                  type="button"
                  className="absolute pointer-events-auto"
                  style={{ top: 0, left: '50%', marginLeft: -10 }}
                  animate={{ rotate: 360 }}
                  transition={{ duration: animDuration, repeat: Infinity, ease: 'linear' }}
                  onClick={() => setSelectedSubsystem(sub)}
                  title={sub.name}
                >
                  <span
                    className={`block w-5 h-5 -ml-0 rounded-full border ${
                      isSelected
                        ? 'bg-cyan-400 border-cyan-200'
                        : sub.status === 'offline' || sub.status === 'warning'
                          ? 'bg-amber-500/80 border-amber-300/50'
                          : 'bg-slate-500 border-slate-400/40'
                    }`}
                  />
                </motion.button>
              </div>
            );
          })}
        </div>
      )}

      {selectedSubsystem && visibleSubsystems.some((sub) => sub.id === selectedSubsystem.id) && (
        <div className="mt-2 text-[11px] font-mono text-slate-400 flex flex-wrap gap-3">
          <span className="text-slate-200">{selectedSubsystem.name}</span>
          <span>status {selectedSubsystem.status}</span>
          <span>
            load{' '}
            {selectedSubsystem.loadPercentage != null
              ? `${selectedSubsystem.loadPercentage}%`
              : '—'}
          </span>
          <span>
            health{' '}
            {selectedSubsystem.health != null ? `${selectedSubsystem.health}%` : '—'}
          </span>
        </div>
      )}
    </Card>
  );
}
