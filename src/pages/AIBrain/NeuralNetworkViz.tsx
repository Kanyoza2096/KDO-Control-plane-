import { motion } from 'motion/react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Sparkles, Cpu } from 'lucide-react';

export function NeuralNetworkViz() {
  const LAYERS = [
    { name: 'Input Embeddings', nodes: 6, color: '#38bdf8' },
    { name: 'Self-Attention 0-16', nodes: 8, color: '#818cf8' },
    { name: 'MoE Expert Gate', nodes: 5, color: '#c084fc' },
    { name: 'Feed-Forward MLP', nodes: 7, color: '#06b6d4' },
    { name: 'Softmax / Logits', nodes: 4, color: '#10b981' },
  ];

  return (
    <Card className="h-full justify-between" glow="purple">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-violet-400" />
          <h2 className="text-sm font-bold font-mono text-white tracking-wide uppercase">
            Transformer Synapse &amp; Attention Flow
          </h2>
        </div>
        <Badge variant="purple" size="sm" liveDot>
          MODEL ARCHITECTURE
        </Badge>
      </div>

      {/* Network Synapse Graphic */}
      <div className="relative w-full h-[320px] rounded-2xl bg-[#060912] border border-slate-800/90 p-4 flex items-center justify-around overflow-hidden cyber-grid">
        {LAYERS.map((layer, lIdx) => (
          <div key={lIdx} className="flex flex-col items-center justify-center gap-3 z-10">
            <span className="text-[9px] font-mono text-slate-400 uppercase tracking-widest text-center max-w-[65px] h-6 flex items-center justify-center">
              {layer.name}
            </span>

            <div className="flex flex-col gap-2.5 items-center">
              {Array.from({ length: layer.nodes }).map((_, nIdx) => (
                <motion.div
                  key={nIdx}
                  animate={{
                    scale: [1, 1.25, 1],
                    boxShadow: [
                      `0 0 5px ${layer.color}40`,
                      `0 0 15px ${layer.color}90`,
                      `0 0 5px ${layer.color}40`,
                    ],
                  }}
                  transition={{
                    duration: 1.5 + (nIdx % 3) * 0.4,
                    repeat: Infinity,
                    delay: lIdx * 0.2 + nIdx * 0.1,
                  }}
                  className="w-4 h-4 rounded-full border border-white/40 cursor-pointer"
                  style={{ backgroundColor: layer.color }}
                  title={`${layer.name} Node #${nIdx + 1}`}
                />
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="pt-2 border-t border-slate-800 text-[11px] font-mono text-slate-400 flex items-center justify-between">
        <span>QUANTIZATION: FP8 HYBRID</span>
        <span className="text-slate-500 font-semibold">Architecture view — not live telemetry</span>
      </div>
    </Card>
  );
}
