import { ReactNode } from 'react';
import { Card } from '../../components/ui/Card';
import { OODAPhase } from './types';
import { Eye, Compass, GitMerge, Zap } from 'lucide-react';

interface OODALoopVisualizerProps {
  currentPhase: OODAPhase;
}

export function OODALoopVisualizer({ currentPhase }: OODALoopVisualizerProps) {
  const PHASES: { id: OODAPhase; label: string; icon: ReactNode; desc: string }[] = [
    {
      id: 'OBSERVE',
      label: '1. OBSERVE',
      icon: <Eye className="w-5 h-5 text-cyan-400" />,
      desc: 'Ingesting authoritative backend events, telemetry feeds, and database commit signals.',
    },
    {
      id: 'ORIENT',
      label: '2. ORIENT',
      icon: <Compass className="w-5 h-5 text-purple-400" />,
      desc: 'Contextualizing signals against historical baseline embeddings and threat models.',
    },
    {
      id: 'DECIDE',
      label: '3. DECIDE',
      icon: <GitMerge className="w-5 h-5 text-amber-400" />,
      desc: 'Evaluating multi-agent consensus policy and safety constraints.',
    },
    {
      id: 'ACT',
      label: '4. ACT',
      icon: <Zap className="w-5 h-5 text-emerald-400" />,
      desc: 'Dispatching governed actions only after policy authorization and verification.',
    },
  ];

  return (
    <Card variant="glass" className="p-5 space-y-4 font-mono">
      <div className="flex items-center justify-between border-b border-white/5 pb-2">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200">
          OODA Loop State Machine Execution
        </h2>
        <span className="text-xs font-bold text-cyan-400 flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
          ACTIVE PHASE: {currentPhase}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {PHASES.map((ph) => {
          const isActive = currentPhase === ph.id;
          return (
            <div
              key={ph.id}
              className={`p-4 rounded-xl border transition-all duration-300 relative ${
                isActive
                  ? 'bg-cyan-500/10 border-cyan-500/50 text-cyan-200 shadow-[0_0_20px_rgba(6,182,212,0.2)]'
                  : 'bg-slate-950/60 border-white/5 text-slate-400'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="font-bold text-xs">{ph.label}</span>
                <div className="p-1.5 rounded-lg bg-white/5 border border-white/10">{ph.icon}</div>
              </div>
              <p className="text-[11px] leading-relaxed text-slate-300">{ph.desc}</p>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
